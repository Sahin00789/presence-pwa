import type { InferenceSession } from 'onnxruntime-web';
import { ensureManifestAsset, type BiometricAsset, type BiometricManifest } from './assetManager';

let runtime: typeof import('onnxruntime-web') | null = null;
const sessions = new Map<string, Promise<InferenceSession>>();

async function getRuntime() {
  if (!runtime) {
    runtime = await import('onnxruntime-web');
    runtime.env.logLevel = 'error';
    runtime.env.wasm.numThreads = 1;
    // Vite does not copy the runtime's WASM binaries automatically, so load the
    // version-pinned files that ship alongside this dependency.
    runtime.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
  }
  return runtime;
}

/** Build a float32 tensor through the shared runtime without eagerly loading it. */
export async function createFloat32Tensor(data: Float32Array, dims: number[]) {
  const ort = await getRuntime();
  return new ort.Tensor('float32', data, dims);
}

/** Lazily load a verified model and share one inference session across all biometric flows. */
export async function acquireModelSession(manifest: BiometricManifest, asset: BiometricAsset): Promise<InferenceSession> {
  const key = `${asset.id}@${asset.version}`;
  let session = sessions.get(key);
  if (!session) {
    session = (async () => {
      const [ort, model] = await Promise.all([getRuntime(), ensureManifestAsset(manifest, asset.id)]);
      return ort.InferenceSession.create(new Uint8Array(await model.arrayBuffer()), {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });
    })();
    sessions.set(key, session);
    session.catch(() => { if (sessions.get(key) === session) sessions.delete(key); });
  }
  return session;
}

/** Release a session after the current enrollment or attendance verification ends. */
export async function releaseModelSession(assetId: string, version: string) {
  const key = `${assetId}@${version}`;
  const sessionPromise = sessions.get(key);
  if (!sessionPromise) return;
  sessions.delete(key);
  const session = await sessionPromise.catch(() => null);
  await session?.release();
}

export async function releaseAllModelSessions() {
  const pending = [...sessions.values()]; sessions.clear();
  const loaded = await Promise.all(pending.map((item) => item.catch(() => null)));
  await Promise.all(loaded.map((session) => session?.release()));
}
