import { useCallback, useEffect, useState } from 'react';
import { checkBiometricAssets, type BiometricAssetCheck } from './assetManager';

export type BiometricAssetCheckState =
  | { status: 'checking' }
  | { status: 'ready'; check: BiometricAssetCheck }
  | { status: 'missing'; check: BiometricAssetCheck }
  | { status: 'error'; message: string };

/** Checks the on-device model cache without downloading anything. */
export function useBiometricAssetCheck() {
  const [state, setState] = useState<BiometricAssetCheckState>({ status: 'checking' });

  const recheck = useCallback(async () => {
    setState({ status: 'checking' });
    try {
      const result = await checkBiometricAssets();
      setState(result.ready ? { status: 'ready', check: result } : { status: 'missing', check: result });
    } catch (cause) {
      setState({
        status: 'error',
        message: cause instanceof Error ? cause.message : 'Could not check the on-device biometric models.',
      });
    }
  }, []);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  return { state, recheck };
}
