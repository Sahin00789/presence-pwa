import type { InferenceSession } from 'onnxruntime-web';
import { ensureManifestAsset, fetchBiometricManifest, type AssetProgress } from '../asset-manager/assetManager';
import { acquireModelSession, createFloat32Tensor } from '../asset-manager/onnxRuntimeManager';

const DETECT_SIZE = 320;
const SCORE_THRESHOLD = 0.6;
const NMS_THRESHOLD = 0.3;

// OpenCV FaceRecognizerSF destination landmarks for a 112x112 crop.
const DESTINATION_LANDMARKS: ReadonlyArray<readonly [number, number]> = [
  [38.2946, 51.6963],
  [73.5318, 51.5014],
  [56.0252, 71.7366],
  [41.5493, 92.3655],
  [70.7299, 92.2041],
];

export type FaceLandmark = readonly [number, number];

export type FaceDetection = {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
  landmarks: FaceLandmark[];
};

export type FacePipeline = {
  detector: InferenceSession;
  recognizer: InferenceSession;
  modelVersion: string;
  embeddingVersion: string;
};

type Candidate = FaceDetection;

const detectCanvas = document.createElement('canvas');
const detectContext = detectCanvas.getContext('2d', { willReadFrequently: true });
const alignCanvas = document.createElement('canvas');
const alignContext = alignCanvas.getContext('2d', { willReadFrequently: true });
alignCanvas.width = 112;
alignCanvas.height = 112;

export async function loadFacePipeline(onProgress?: (progress: AssetProgress) => void): Promise<FacePipeline> {
  const manifest = await fetchBiometricManifest();
  if (manifest.status !== 'ready') {
    throw new Error('Face enrollment is not available yet. Ask your administrator to publish the biometric models.');
  }
  const detectorAsset = manifest.assets.find(asset => asset.id === 'face_detection_yunet');
  const recognizerAsset = manifest.assets.find(asset => asset.id === 'face_recognition_sface');
  if (!detectorAsset || !recognizerAsset) {
    throw new Error('The face models are missing from the biometric manifest.');
  }

  // Download the recognizer and its detector dependency together so progress is
  // reported for the full payload before inference sessions start.
  await ensureManifestAsset(manifest, recognizerAsset.id, onProgress);
  const [detector, recognizer] = await Promise.all([
    acquireModelSession(manifest, detectorAsset),
    acquireModelSession(manifest, recognizerAsset),
  ]);

  return {
    detector,
    recognizer,
    modelVersion: `${detectorAsset.id}@${detectorAsset.version}+${recognizerAsset.id}@${recognizerAsset.version}`,
    embeddingVersion: `${recognizerAsset.id}-${recognizerAsset.version}-128`,
  };
}

export function videoReady(video: HTMLVideoElement) {
  return video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0;
}

// The detector uses one shared canvas. Serialise calls so the live blink check
// and the enrollment/verification sample capture cannot overwrite each other.
let detectionQueue: Promise<unknown> = Promise.resolve();

export function detectFace(
  video: HTMLVideoElement,
  detector: InferenceSession,
  threshold = SCORE_THRESHOLD,
): Promise<FaceDetection | null> {
  const task = detectionQueue.then(() => detectFaceNow(video, detector, threshold));
  detectionQueue = task.then(() => undefined, () => undefined);
  return task;
}

async function detectFaceNow(
  video: HTMLVideoElement,
  detector: InferenceSession,
  threshold: number,
): Promise<FaceDetection | null> {
  if (!videoReady(video) || !detectContext) return null;

  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  const scale = Math.min(DETECT_SIZE / sourceWidth, DETECT_SIZE / sourceHeight);
  const drawWidth = Math.round(sourceWidth * scale);
  const drawHeight = Math.round(sourceHeight * scale);
  const offsetX = Math.floor((DETECT_SIZE - drawWidth) / 2);
  const offsetY = Math.floor((DETECT_SIZE - drawHeight) / 2);

  detectCanvas.width = DETECT_SIZE;
  detectCanvas.height = DETECT_SIZE;
  detectContext.fillStyle = '#000';
  detectContext.fillRect(0, 0, DETECT_SIZE, DETECT_SIZE);
  detectContext.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
  const pixels = detectContext.getImageData(0, 0, DETECT_SIZE, DETECT_SIZE).data;

  const plane = DETECT_SIZE * DETECT_SIZE;
  const input = new Float32Array(plane * 3);
  for (let index = 0, pixel = 0; index < pixels.length; index += 4, pixel += 1) {
    input[pixel] = pixels[index]; // B
    input[plane + pixel] = pixels[index + 1]; // G
    input[plane * 2 + pixel] = pixels[index + 2]; // R
  }

  const tensor = createFloat32Tensor(input, [1, 3, DETECT_SIZE, DETECT_SIZE]);
  return tensor.then(async tensorValue => {
    const outputs = await detector.run({ input: tensorValue });
    const candidates: Candidate[] = [];
    for (const stride of [8, 16, 32]) {
      collectCandidates(outputs as Record<string, { data: Float32Array }>, stride, threshold, candidates);
    }
    const best = suppressOverlaps(candidates)[0];
    if (!best) return null;

    const unproject = (value: number, offset: number) => (value - offset) / scale;
    return {
      x: unproject(best.x, offsetX),
      y: unproject(best.y, offsetY),
      width: best.width / scale,
      height: best.height / scale,
      score: best.score,
      landmarks: best.landmarks.map(([x, y]) => [unproject(x, offsetX), unproject(y, offsetY)] as const),
    };
  });
}

function collectCandidates(
  outputs: Record<string, { data: Float32Array }>,
  stride: number,
  threshold: number,
  candidates: Candidate[],
) {
  const classification = outputs[`cls_${stride}`]?.data;
  const objectness = outputs[`obj_${stride}`]?.data;
  const bbox = outputs[`bbox_${stride}`]?.data;
  const keypoints = outputs[`kps_${stride}`]?.data;
  if (!classification || !objectness || !bbox || !keypoints) return;

  const columns = Math.ceil(DETECT_SIZE / stride);
  const rows = Math.ceil(DETECT_SIZE / stride);
  const anchors = Math.min(classification.length, rows * columns);
  for (let index = 0; index < anchors; index += 1) {
    const score = Math.sqrt(clamp01(classification[index]) * clamp01(objectness[index]));
    if (!Number.isFinite(score) || score < threshold) continue;

    const row = Math.floor(index / columns);
    const column = index % columns;
    const centerX = (column + bbox[index * 4]) * stride;
    const centerY = (row + bbox[index * 4 + 1]) * stride;
    const width = Math.exp(bbox[index * 4 + 2]) * stride;
    const height = Math.exp(bbox[index * 4 + 3]) * stride;
    if (![centerX, centerY, width, height].every(Number.isFinite) || width < 8 || height < 8) continue;

    const landmarks: FaceLandmark[] = [];
    for (let point = 0; point < 5; point += 1) {
      landmarks.push([
        (keypoints[index * 10 + point * 2] + column) * stride,
        (keypoints[index * 10 + point * 2 + 1] + row) * stride,
      ]);
    }
    candidates.push({ x: centerX - width / 2, y: centerY - height / 2, width, height, score, landmarks });
  }
}

function suppressOverlaps(candidates: Candidate[]) {
  const sorted = [...candidates].sort((left, right) => right.score - left.score);
  const kept: Candidate[] = [];
  for (const candidate of sorted) {
    if (kept.every(other => intersectionOverUnion(candidate, other) <= NMS_THRESHOLD)) kept.push(candidate);
    if (kept.length >= 32) break;
  }
  return kept;
}

function intersectionOverUnion(left: Candidate, right: Candidate) {
  const x1 = Math.max(left.x, right.x);
  const y1 = Math.max(left.y, right.y);
  const x2 = Math.min(left.x + left.width, right.x + right.width);
  const y2 = Math.min(left.y + left.height, right.y + right.height);
  const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = left.width * left.height + right.width * right.height - intersection;
  return union > 0 ? intersection / union : 0;
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export async function captureEnrollmentSamples(
  video: HTMLVideoElement,
  pipeline: FacePipeline,
  options: { samples?: number; onProgress?: (captured: number, total: number) => void } = {},
) {
  const target = options.samples ?? 3;
  const embeddings: number[][] = [];
  let attempts = 0;
  while (embeddings.length < target && attempts < target * 4) {
    attempts += 1;
    const detection = await detectFace(video, pipeline.detector);
    if (detection && detection.width >= 56 && detection.height >= 56) {
      embeddings.push(await embeddingForDetection(video, detection, pipeline.recognizer));
      options.onProgress?.(embeddings.length, target);
    }
    if (embeddings.length < target) await delay(120);
  }
  if (embeddings.length < Math.min(2, target)) {
    throw new Error('We could not capture a clear face. Improve the lighting, keep your face centred, and try again.');
  }
  return { embedding: averageEmbeddings(embeddings), samples: embeddings.length };
}

async function embeddingForDetection(video: HTMLVideoElement, detection: FaceDetection, recognizer: InferenceSession) {
  if (!alignContext) throw new Error('This browser cannot prepare the face image for enrollment.');
  const transform = similarityTransform(detection.landmarks, DESTINATION_LANDMARKS);

  alignContext.setTransform(1, 0, 0, 1, 0, 0);
  alignContext.clearRect(0, 0, 112, 112);
  alignContext.fillStyle = '#000';
  alignContext.fillRect(0, 0, 112, 112);
  alignContext.imageSmoothingEnabled = true;
  alignContext.imageSmoothingQuality = 'high';
  alignContext.setTransform(transform.a, transform.b, -transform.b, transform.a, transform.tx, transform.ty);
  alignContext.drawImage(video, 0, 0);
  alignContext.setTransform(1, 0, 0, 1, 0, 0);

  const pixels = alignContext.getImageData(0, 0, 112, 112).data;
  const plane = 112 * 112;
  const input = new Float32Array(plane * 3);
  for (let index = 0, pixel = 0; index < pixels.length; index += 4, pixel += 1) {
    input[pixel] = pixels[index]; // R
    input[plane + pixel] = pixels[index + 1]; // G
    input[plane * 2 + pixel] = pixels[index + 2]; // B
  }

  const tensor = await createFloat32Tensor(input, [1, 3, 112, 112]);
  const output = await recognizer.run({ data: tensor });
  const feature = output.fc1?.data as Float32Array | undefined;
  if (!feature || feature.length !== 128) throw new Error('The face recognizer returned an unexpected result.');
  return l2Normalise(Array.from(feature));
}

function similarityTransform(source: ReadonlyArray<FaceLandmark>, destination: ReadonlyArray<readonly [number, number]>) {
  const count = Math.min(source.length, destination.length);
  let sourceMeanX = 0;
  let sourceMeanY = 0;
  let destinationMeanX = 0;
  let destinationMeanY = 0;
  for (let index = 0; index < count; index += 1) {
    sourceMeanX += source[index][0];
    sourceMeanY += source[index][1];
    destinationMeanX += destination[index][0];
    destinationMeanY += destination[index][1];
  }
  sourceMeanX /= count;
  sourceMeanY /= count;
  destinationMeanX /= count;
  destinationMeanY /= count;

  let numeratorA = 0;
  let numeratorB = 0;
  let denominator = 0;
  for (let index = 0; index < count; index += 1) {
    const sourceX = source[index][0] - sourceMeanX;
    const sourceY = source[index][1] - sourceMeanY;
    const destinationX = destination[index][0] - destinationMeanX;
    const destinationY = destination[index][1] - destinationMeanY;
    numeratorA += sourceX * destinationX + sourceY * destinationY;
    numeratorB += sourceX * destinationY - sourceY * destinationX;
    denominator += sourceX * sourceX + sourceY * sourceY;
  }
  if (denominator === 0) throw new Error('Face landmarks could not be aligned.');
  const a = numeratorA / denominator;
  const b = numeratorB / denominator;
  return {
    a,
    b,
    tx: destinationMeanX - (a * sourceMeanX - b * sourceMeanY),
    ty: destinationMeanY - (b * sourceMeanX + a * sourceMeanY),
  };
}

function averageEmbeddings(embeddings: number[][]) {
  const averaged = new Array<number>(embeddings[0].length).fill(0);
  for (const embedding of embeddings) {
    for (let index = 0; index < averaged.length; index += 1) averaged[index] += embedding[index];
  }
  for (let index = 0; index < averaged.length; index += 1) averaged[index] /= embeddings.length;
  return l2Normalise(averaged);
}

function l2Normalise(values: number[]) {
  const norm = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  if (!Number.isFinite(norm) || norm === 0) throw new Error('The face template could not be generated. Try again.');
  return values.map(value => value / norm);
}

function delay(ms: number) {
  return new Promise(resolve => window.setTimeout(resolve, ms));
}
