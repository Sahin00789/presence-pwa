import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { InferenceSession } from 'onnxruntime-web';
import { detectFace, videoReady, type FaceDetection } from './faceEnrollment';

export type BlinkLivenessStatus = 'idle' | 'calibrating' | 'waiting' | 'passed';

export type BlinkLiveness = {
  status: BlinkLivenessStatus;
  instruction: string;
  passed: boolean;
  faceScore: number | null;
  reset: () => void;
};

// Client-side heuristic: track a tight patch around each YuNet eye landmark and
// look for an open -> closed -> open contrast drop. This is a liveness prompt,
// not a spoof-resistant detector. Tune these thresholds on real devices.
const FACE_LOST_MS = 700;
const DETECT_INTERVAL_MS = 180;
const SAMPLE_INTERVAL_MS = 45;
const STABLE_DETECTIONS = 3;
const CALIBRATION_SAMPLES = 12;
const CALIBRATION_MS = 650;
const MIN_BASELINE = 2;
const DROP_RATIO = 0.75;
const DROP_MIN = 1.0;
const RECOVER_RATIO = 0.86;
const HIGH_SCORE_RATIO = 1.3;
const HIGH_SCORE_SAMPLES = 6;
const MIN_CLOSED_MS = 60;
const MAX_CLOSED_MS = 1_600;
const FACE_MOVE_RATIO = 0.18;
const FACE_RESIZE_RATIO = 0.22;

const DEFAULT_INSTRUCTION = 'Look straight into the camera and keep your face inside the oval.';
const START_INSTRUCTION = 'Keep your face inside the oval to start the liveness check.';
const OPEN_EYES_INSTRUCTION = 'Keep your eyes open and hold still while we recheck liveness.';
const WAITING_INSTRUCTION = 'Blink once to confirm you are a live person.';
const PASSED_INSTRUCTION = 'Liveness confirmed. You can continue.';

type EyeCenter = readonly [number, number];

function median(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function eyeOpenScore(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  center: EyeCenter,
  face: FaceDetection,
) {
  const width = Math.max(8, Math.round(face.width * 0.22));
  const height = Math.max(6, Math.round(face.height * 0.1));
  const left = Math.round(center[0] - width / 2);
  const top = Math.round(center[1] - height / 2);
  const sourceLeft = Math.max(0, left);
  const sourceTop = Math.max(0, top);
  const sourceWidth = Math.min(video.videoWidth - sourceLeft, width - (sourceLeft - left));
  const sourceHeight = Math.min(video.videoHeight - sourceTop, height - (sourceTop - top));
  if (sourceWidth < 4 || sourceHeight < 4) return null;

  // A tight patch around each eye keeps eyebrows and most skin out of the
  // signal. An open eye has strong pupil/sclera contrast and edges; a blink
  // makes the patch flatter, so both the variance and edge energy drop.
  const canvas = context.canvas;
  canvas.width = sourceWidth;
  canvas.height = sourceHeight;
  context.drawImage(video, sourceLeft, sourceTop, sourceWidth, sourceHeight, 0, 0, sourceWidth, sourceHeight);
  const { data } = context.getImageData(0, 0, sourceWidth, sourceHeight);

  let sum = 0;
  let sumSquares = 0;
  let edge = 0;
  let edgeCount = 0;
  for (let row = 0; row < sourceHeight; row += 1) {
    for (let column = 0; column < sourceWidth; column += 1) {
      const index = (row * sourceWidth + column) * 4;
      const luminance = 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2];
      sum += luminance;
      sumSquares += luminance * luminance;
      if (column > 0) {
        const previousIndex = index - 4;
        const previous = 0.299 * data[previousIndex] + 0.587 * data[previousIndex + 1] + 0.114 * data[previousIndex + 2];
        edge += Math.abs(luminance - previous);
        edgeCount += 1;
      }
    }
  }

  const count = sourceWidth * sourceHeight;
  const mean = sum / count;
  const variance = Math.max(0, sumSquares / count - mean * mean);
  return Math.sqrt(variance) * 0.75 + (edgeCount ? edge / edgeCount : 0) * 0.25;
}

function faceMoved(left: FaceDetection, right: FaceDetection) {
  const leftCenterX = left.x + left.width / 2;
  const leftCenterY = left.y + left.height / 2;
  const rightCenterX = right.x + right.width / 2;
  const rightCenterY = right.y + right.height / 2;
  return Math.hypot(rightCenterX - leftCenterX, rightCenterY - leftCenterY) > right.width * FACE_MOVE_RATIO
    || Math.abs(right.width - left.width) > left.width * FACE_RESIZE_RATIO
    || Math.abs(right.height - left.height) > left.height * FACE_RESIZE_RATIO;
}

export function useBlinkLiveness({
  videoRef,
  detector,
  enabled,
}: {
  videoRef: RefObject<HTMLVideoElement>;
  detector: InferenceSession | null;
  enabled: boolean;
}): BlinkLiveness {
  const [status, setStatus] = useState<BlinkLivenessStatus>('idle');
  const [instruction, setInstruction] = useState(DEFAULT_INSTRUCTION);
  const [faceScore, setFaceScore] = useState<number | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const reset = useCallback(() => {
    setStatus('idle');
    setInstruction(DEFAULT_INSTRUCTION);
    setFaceScore(null);
    setResetToken(token => token + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !detector) {
      setStatus('idle');
      setInstruction(DEFAULT_INSTRUCTION);
      return;
    }
    const video = videoRef.current;
    if (!video) {
      setStatus('idle');
      return;
    }

    const canvas = canvasRef.current ?? document.createElement('canvas');
    canvasRef.current = canvas;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      setStatus('idle');
      setInstruction('This browser cannot run the liveness check.');
      return;
    }

    let cancelled = false;
    let frame = 0;
    let phase: BlinkLivenessStatus = 'calibrating';
    let lastInstruction = '';
    let detecting = false;
    let lastDetectAt = 0;
    let lastSampleAt = 0;
    let lastFaceAt = 0;
    let lastFace: FaceDetection | null = null;
    let smoothedEyes: [EyeCenter, EyeCenter] | null = null;
    let previousBox: FaceDetection | null = null;
    let stableDetections = 0;
    let baselineSamples: number[] = [];
    let calibrationStartedAt = 0;
    let baseline: number | null = null;
    let smoothedScore: number | null = null;
    let closingStartedAt = 0;
    let closingFace: FaceDetection | null = null;
    let recoverySamples = 0;
    let highScoreSamples = 0;

    const updateInstruction = (next: string) => {
      if (next !== lastInstruction) {
        lastInstruction = next;
        setInstruction(next);
      }
    };
    const updateStatus = (next: BlinkLivenessStatus) => {
      phase = next;
      setStatus(next);
    };
    const resetCalibration = () => {
      baselineSamples = [];
      calibrationStartedAt = 0;
      baseline = null;
      smoothedScore = null;
      closingStartedAt = 0;
      closingFace = null;
      recoverySamples = 0;
      highScoreSamples = 0;
      if (phase !== 'calibrating') updateStatus('calibrating');
    };

    updateStatus('calibrating');
    updateInstruction(START_INSTRUCTION);

    const tick = (timestamp: number) => {
      if (cancelled) return;
      if (phase === 'passed') {
        window.cancelAnimationFrame(frame);
        return;
      }
      frame = window.requestAnimationFrame(tick);
      if (!videoReady(video)) return;

      if (!detecting && timestamp - lastDetectAt >= DETECT_INTERVAL_MS) {
        lastDetectAt = timestamp;
        detecting = true;
        void detectFace(video, detector)
          .then(next => {
            if (cancelled || phase === 'passed') return;
            if (!next) {
              if (timestamp - lastFaceAt > FACE_LOST_MS) {
                lastFace = null;
                smoothedEyes = null;
                previousBox = null;
                stableDetections = 0;
                resetCalibration();
                setFaceScore(null);
                updateInstruction(START_INSTRUCTION);
              }
              return;
            }

            lastFaceAt = performance.now();
            setFaceScore(Number(next.score.toFixed(2)));
            if (previousBox && faceMoved(previousBox, next)) {
              stableDetections = 0;
              resetCalibration();
              updateInstruction('Hold still and keep your face inside the oval.');
            } else {
              stableDetections += 1;
            }
            previousBox = next;
            lastFace = next;

            const eyes = [next.landmarks[0], next.landmarks[1]] as [EyeCenter, EyeCenter];
            smoothedEyes = smoothedEyes
              ? [
                [
                  smoothedEyes[0][0] * 0.55 + eyes[0][0] * 0.45,
                  smoothedEyes[0][1] * 0.55 + eyes[0][1] * 0.45,
                ],
                [
                  smoothedEyes[1][0] * 0.55 + eyes[1][0] * 0.45,
                  smoothedEyes[1][1] * 0.55 + eyes[1][1] * 0.45,
                ],
              ]
              : eyes;
          })
          .catch(() => undefined)
          .finally(() => {
            detecting = false;
          });
      }

      if (!smoothedEyes || !lastFace || timestamp - lastFaceAt > FACE_LOST_MS) return;
      if (timestamp - lastSampleAt < SAMPLE_INTERVAL_MS) return;
      lastSampleAt = timestamp;

      const left = eyeOpenScore(context, video, smoothedEyes[0], lastFace);
      const right = eyeOpenScore(context, video, smoothedEyes[1], lastFace);
      if (left === null || right === null) return;

      const score = (left + right) / 2;
      smoothedScore = smoothedScore === null ? score : smoothedScore * 0.15 + score * 0.85;

      if (phase === 'calibrating') {
        if (stableDetections < STABLE_DETECTIONS) {
          updateInstruction('Hold still and keep your face inside the oval.');
          return;
        }
        if (!calibrationStartedAt) calibrationStartedAt = timestamp;
        baselineSamples.push(smoothedScore);
        if (baselineSamples.length < CALIBRATION_SAMPLES || timestamp - calibrationStartedAt < CALIBRATION_MS) return;

        const nextBaseline = median(baselineSamples);
        if (nextBaseline < MIN_BASELINE) {
          baselineSamples = [];
          calibrationStartedAt = 0;
          updateInstruction('Move closer to the camera or into brighter light, and keep your eyes open.');
          return;
        }
        baseline = nextBaseline;
        smoothedScore = nextBaseline;
        updateStatus('waiting');
        updateInstruction(WAITING_INSTRUCTION);
        return;
      }

      if (phase !== 'waiting' || baseline === null) return;

      if (!closingStartedAt) {
        if (smoothedScore > baseline * HIGH_SCORE_RATIO) {
          highScoreSamples += 1;
          if (highScoreSamples >= HIGH_SCORE_SAMPLES) {
            // The initial baseline was probably captured with the eyes partly
            // closed or in different light. Relearn it from the clearly open eyes.
            resetCalibration();
            updateInstruction(OPEN_EYES_INSTRUCTION);
            return;
          }
        } else {
          highScoreSamples = 0;
        }

        const dropped = smoothedScore < baseline * DROP_RATIO && baseline - smoothedScore >= DROP_MIN;
        if (dropped) {
          closingStartedAt = timestamp;
          closingFace = lastFace;
          recoverySamples = 0;
          highScoreSamples = 0;
        } else {
          // Track slow lighting changes while the eyes are open.
          baseline = baseline * 0.985 + smoothedScore * 0.015;
        }
        return;
      }

      if (smoothedScore > baseline * RECOVER_RATIO) {
        recoverySamples += 1;
        if (recoverySamples < 2) return;

        const closedFor = timestamp - closingStartedAt;
        const stable = closingFace ? !faceMoved(closingFace, lastFace) : false;
        if (stable && closedFor >= MIN_CLOSED_MS && closedFor <= MAX_CLOSED_MS) {
          updateStatus('passed');
          updateInstruction(PASSED_INSTRUCTION);
          return;
        }
        closingStartedAt = 0;
        closingFace = null;
        recoverySamples = 0;
        updateInstruction(WAITING_INSTRUCTION);
        return;
      }

      recoverySamples = 0;
      if (timestamp - closingStartedAt > MAX_CLOSED_MS) {
        closingStartedAt = 0;
        closingFace = null;
        updateInstruction('Keep your eyes open, then blink once.');
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      setStatus('idle');
      setInstruction(DEFAULT_INSTRUCTION);
    };
  }, [detector, enabled, resetToken, videoRef]);

  return { status, instruction, passed: status === 'passed', faceScore, reset };
}
