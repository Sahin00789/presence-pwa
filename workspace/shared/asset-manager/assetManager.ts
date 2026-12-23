import { api } from '../../../api/client';

export type BiometricAsset = {
  id: string;
  version: string;
  url: string;
  sha256: string;
  fileSize: number;
  required: boolean;
  dependencies: string[];
};
export type BiometricManifest = { version: string; status: 'ready' | 'unconfigured' | 'disabled'; assets: BiometricAsset[] };
export type AssetProgress = { id: string; received: number; total: number; phase: 'downloading' | 'ready' | 'error'; attempt?: number; error?: string };

export const FACE_MODEL_ASSET_IDS = ['face_detection_yunet', 'face_recognition_sface'] as const;

export type BiometricAssetCheck = {
  manifest: BiometricManifest;
  ready: boolean;
  missingIds: string[];
};

/**
 * Reports whether the requested models are already cached and verified on this
 * device. It never downloads anything, so dialogs can tell the user to visit the
 * asset manager before starting a camera flow.
 */
export async function checkBiometricAssets(assetIds: readonly string[] = FACE_MODEL_ASSET_IDS): Promise<BiometricAssetCheck> {
  const manifest = await fetchBiometricManifest();
  if (manifest.status !== 'ready') return { manifest, ready: false, missingIds: [...assetIds] };
  const results = await Promise.all(
    assetIds.map(async (id) => {
      const asset = manifest.assets.find((entry) => entry.id === id);
      return { id, cached: Boolean(asset && await isAssetCached(asset)) };
    }),
  );
  const missingIds = results.filter((result) => !result.cached).map((result) => result.id);
  return { manifest, ready: missingIds.length === 0, missingIds };
}

const DB_NAME = 'presence-verified-assets';
const DB_VERSION = 1;
const STORE = 'assets';
const inFlight = new Map<string, Promise<Blob>>();
const attempts = new Map<string, number>();
const listeners = new Set<(progress: AssetProgress) => void>();
const emit = (progress: AssetProgress) => listeners.forEach((listener) => listener(progress));

export function subscribeAssetProgress(listener: (progress: AssetProgress) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export async function fetchBiometricManifest(): Promise<BiometricManifest> {
  const manifest = await api<BiometricManifest>('/assets/manifest');
  if (!manifest || typeof manifest.version !== 'string' || !Array.isArray(manifest.assets)) throw new Error('Biometric asset manifest is invalid.');
  const ids = new Set<string>();
  for (const asset of manifest.assets) {
    if (!asset.id || ids.has(asset.id) || !asset.version || !/^https:\/\//i.test(asset.url) || !/^[a-f\d]{64}$/i.test(asset.sha256) || !Number.isSafeInteger(asset.fileSize) || asset.fileSize <= 0 || !Array.isArray(asset.dependencies)) throw new Error(`Biometric asset entry is invalid: ${asset.id || 'unknown'}`);
    ids.add(asset.id);
  }
  return manifest;
}

export async function ensureBiometricAsset(asset: BiometricAsset, onProgress?: (progress: AssetProgress) => void): Promise<Blob> {
  const key = `${asset.id}@${asset.version}`;
  const cached = await readAsset(key);
  if (cached && cached.size === asset.fileSize && await hasHash(cached, asset.sha256)) {
    const progress = { id: asset.id, received: cached.size, total: cached.size, phase: 'ready' as const, attempt: attempts.get(key) ?? 0 };
    onProgress?.(progress); emit(progress); return cached;
  }
  const pending = inFlight.get(key);
  if (pending) return pending;
  const attempt = (attempts.get(key) ?? 0) + 1;
  attempts.set(key, attempt);
  const download = downloadAndVerify(asset, onProgress, attempt).finally(() => inFlight.delete(key));
  inFlight.set(key, download);
  return download;
}

export async function ensureManifestAsset(manifest: BiometricManifest, assetId: string, onProgress?: (progress: AssetProgress) => void): Promise<Blob> {
  if (manifest.status !== 'ready') throw new Error('Biometric assets have not been published and validated.');
  const byId = new Map(manifest.assets.map((asset) => [asset.id, asset]));
  const visiting = new Set<string>(); const visited = new Set<string>(); const ordered: BiometricAsset[] = [];
  const visit = (id: string) => {
    if (visited.has(id)) return;
    if (visiting.has(id)) throw new Error('Biometric asset dependencies contain a cycle.');
    const asset = byId.get(id); if (!asset) throw new Error(`Biometric asset dependency is missing: ${id}`);
    visiting.add(id); for (const dependency of asset.dependencies) visit(dependency);
    visiting.delete(id); visited.add(id); ordered.push(asset);
  };
  visit(assetId);
  let requested: Blob | undefined;
  for (const asset of ordered) {
    const downloaded = await ensureBiometricAsset(asset, onProgress);
    if (asset.id === assetId) requested = downloaded;
  }
  if (!requested) throw new Error(`Biometric asset is unavailable: ${assetId}`);
  return requested;
}

async function downloadAndVerify(asset: BiometricAsset, onProgress: ((progress: AssetProgress) => void) | undefined, attempt: number) {
  try {
    const response = await fetch(asset.url, { mode: 'cors', credentials: 'omit', cache: 'no-store' });
    if (!response.ok || !response.body) throw new Error(`Asset download failed (${response.status}).`);
    const reader = response.body.getReader(); const parts: ArrayBuffer[] = []; let received = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      parts.push(Uint8Array.from(value).buffer); received += value.byteLength;
      const progress = { id: asset.id, received, total: asset.fileSize, phase: 'downloading' as const, attempt };
      onProgress?.(progress); emit(progress);
      if (received > asset.fileSize) throw new Error('Downloaded asset size exceeds the manifest.');
    }
    if (received !== asset.fileSize) throw new Error('Downloaded asset size does not match the manifest.');
    const blob = new Blob(parts);
    if (!(await hasHash(blob, asset.sha256))) throw new Error('Downloaded asset failed SHA-256 verification.');
    await writeAsset(`${asset.id}@${asset.version}`, blob);
    const progress = { id: asset.id, received, total: asset.fileSize, phase: 'ready' as const, attempt };
    onProgress?.(progress); emit(progress); return blob;
  } catch (error) {
    const message = error instanceof TypeError ? 'Network or CORS error while downloading the asset.' : error instanceof Error ? error.message : 'Asset download failed.';
    const progress = { id: asset.id, received: 0, total: asset.fileSize, phase: 'error' as const, attempt, error: message };
    onProgress?.(progress); emit(progress); throw error;
  }
}

export async function readCachedAsset(asset: Pick<BiometricAsset, 'id' | 'version'>): Promise<Blob | undefined> {
  try {
    return await readAsset(`${asset.id}@${asset.version}`);
  } catch {
    return undefined;
  }
}

export async function isAssetCached(asset: BiometricAsset): Promise<boolean> {
  const cached = await readCachedAsset(asset);
  return Boolean(cached && cached.size === asset.fileSize && await hasHash(cached, asset.sha256));
}

async function hasHash(blob: Blob, expected: string) {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  const actual = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return actual.toLowerCase() === expected.toLowerCase();
}

function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
}
async function readAsset(key: string): Promise<Blob | undefined> {
  const db = await openStore(); return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    request.onsuccess = () => { db.close(); resolve(request.result as Blob | undefined); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}
async function writeAsset(key: string, blob: Blob) {
  const db = await openStore(); return new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).put(blob, key);
    request.onsuccess = () => { db.close(); resolve(); }; request.onerror = () => { db.close(); reject(request.error); };
  });
}
