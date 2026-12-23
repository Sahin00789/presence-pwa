import { useEffect } from 'react';
import { ensureManifestAsset, fetchBiometricManifest, isAssetCached } from './assetManager';

let started = false;

/** Checks the local asset cache on app open and downloads anything missing. Renders nothing. */
export function AssetAutoDownload() {
  useEffect(() => {
    if (started) return;
    started = true;
    void (async () => {
      try {
        const manifest = await fetchBiometricManifest();
        if (manifest.status !== 'ready') return;
        for (const asset of manifest.assets) {
          if (await isAssetCached(asset)) continue;
          try {
            await ensureManifestAsset(manifest, asset.id);
          } catch {
            // Progress listeners record the failure; the status pill shows it.
          }
        }
      } catch {
        // A manifest failure must not block the app.
      }
    })();
  }, []);

  return null;
}
