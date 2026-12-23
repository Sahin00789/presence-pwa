import { AlertTriangle, CloudDownload, Loader2, RefreshCw } from 'lucide-react';
import type { BiometricAssetCheckState } from './useBiometricAssetCheck';

const assetLabels: Record<string, string> = {
  face_detection_yunet: 'Face detector',
  face_recognition_sface: 'Face recogniser',
};

function missingLabel(ids: string[]) {
  return ids.map((id) => assetLabels[id] ?? id).join(', ');
}

/**
 * Shown inside biometric dialogs when the verified models have not been
 * downloaded to this device. It never starts a download itself; the user is
 * sent to the Biometric assets screen where progress and retries are handled.
 */
export function BiometricAssetCheckNotice({
  state,
  title,
  detail,
  onOpenAssets,
  onRetry,
}: {
  state: Exclude<BiometricAssetCheckState, { status: 'ready' }>;
  title: string;
  detail: string;
  onOpenAssets?: () => void;
  onRetry: () => void;
}) {
  if (state.status === 'checking') {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-8 text-[11px] text-slate-500">
        <Loader2 size={16} className="animate-spin" /> Checking on-device biometric models…
      </div>
    );
  }

  const failed = state.status === 'error';
  const manifestStatus = state.status === 'missing' ? state.check.manifest.status : 'ready';
  const manifestBlocked = state.status === 'missing' && manifestStatus !== 'ready';
  const message = failed
    ? state.message
    : manifestBlocked
      ? manifestStatus === 'disabled'
        ? 'Biometric verification is disabled for this workspace. Ask your administrator before trying again.'
        : 'The workspace biometric asset manifest has not been published yet. Ask your administrator to configure it.'
      : detail;
  const heading = failed
    ? 'Could not check biometric models'
    : manifestBlocked
      ? 'Biometric models are not available'
      : title;
  const missing = state.status === 'missing' && !manifestBlocked && state.check.missingIds.length > 0
    ? missingLabel(state.check.missingIds)
    : null;

  return (
    <div className={`rounded-2xl border p-5 text-center ${failed ? 'border-rose-200/80 bg-rose-50/80' : 'border-amber-200/80 bg-amber-50/80'}`}>
      <span className={`mx-auto grid h-12 w-12 place-items-center rounded-xl bg-white shadow-sm ring-1 ring-inset ${failed ? 'text-rose-600 ring-rose-200/70' : 'text-amber-600 ring-amber-200/70'}`}>
        <AlertTriangle size={23} />
      </span>
      <strong className={`mt-3 block text-sm font-semibold ${failed ? 'text-rose-900' : 'text-amber-900'}`}>
        {heading}
      </strong>
      <p className={`mt-1 text-[11px] leading-5 ${failed ? 'text-rose-800/80' : 'text-amber-800/80'}`}>{message}</p>
      {missing && (
        <p className="mt-1 text-[10px] font-semibold text-amber-700">Missing: {missing}</p>
      )}
      <div className="mt-4 flex flex-col-reverse items-center justify-center gap-2 sm:flex-row">
        <button type="button" onClick={onRetry} className="btn-ghost h-10 px-4 text-xs">
          <RefreshCw size={14} /> Check again
        </button>
        {onOpenAssets && (
          <button type="button" onClick={onOpenAssets} className="btn-primary h-10 px-4 text-xs">
            <CloudDownload size={14} /> Open biometric assets
          </button>
        )}
      </div>
    </div>
  );
}
