import type { RefObject } from 'react';
import { AlertTriangle, Camera, CheckCircle2, Eye, Loader2, RefreshCw, ScanFace, SwitchCamera } from 'lucide-react';
import type { CameraFacingMode, CameraStatus } from './useCameraStream';

export function FaceCameraPreview({
  videoRef,
  status,
  error,
  ready,
  busy,
  progressLabel,
  progressPercent,
  onStart,
  onSwitchCamera,
  facingMode = 'user',
  instruction,
  liveness,
  faceScore,
}: {
  videoRef: RefObject<HTMLVideoElement>;
  status: CameraStatus;
  error: string | null;
  ready: boolean;
  busy: boolean;
  progressLabel: string | null;
  progressPercent: number | null;
  onStart: () => void;
  onSwitchCamera?: () => void;
  facingMode?: CameraFacingMode;
  instruction: string;
  liveness?: { status: 'calibrating' | 'waiting' | 'passed'; label: string };
  faceScore?: number | null;
}) {
  const showVideo = status === 'ready';
  const mirrored = facingMode === 'user';

  return (
    <div className="space-y-2">
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_center,#1e293b_0%,#020617_72%)] ring-1 ring-inset ring-white/10">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        aria-label="Live camera preview"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${mirrored ? 'scale-x-[-1]' : ''} ${showVideo ? 'opacity-100' : 'opacity-0'}`}
      />

      {showVideo && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_34%,rgba(2,6,23,.55)_100%)]" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[72%] w-[52%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-teal-300/70 shadow-[0_0_0_999px_rgba(2,6,23,.18)]" />
          {liveness && (
            <div className={`absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-sm ring-1 ring-inset backdrop-blur ${
              liveness.status === 'passed'
                ? 'bg-emerald-500/90 text-white ring-emerald-200/70'
                : liveness.status === 'waiting'
                  ? 'bg-amber-400/95 text-amber-950 ring-amber-200/80'
                  : 'bg-slate-950/60 text-white/85 ring-white/15'
            }`}>
              {liveness.status === 'passed'
                ? <CheckCircle2 size={12} />
                : <Eye size={12} className={liveness.status === 'waiting' ? 'animate-pulse' : ''} />}
              {liveness.label}
            </div>
          )}
          {typeof faceScore === 'number' && (
            <div className="absolute left-3 top-12 z-10 inline-flex items-center gap-1.5 rounded-full bg-slate-950/60 px-2.5 py-1 text-[10px] font-semibold text-white/90 shadow-sm ring-1 ring-inset ring-white/15 backdrop-blur">
              <ScanFace size={12} className="text-teal-300" />
              Face score {Math.round(faceScore * 100)}%
            </div>
          )}
          {onSwitchCamera && (
            <button
              type="button"
              onClick={onSwitchCamera}
              disabled={busy}
              aria-label={facingMode === 'user' ? 'Switch to back camera' : 'Switch to front camera'}
              title={facingMode === 'user' ? 'Switch to back camera' : 'Switch to front camera'}
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-slate-950/55 text-white ring-1 ring-inset ring-white/20 backdrop-blur transition hover:bg-slate-950/75 disabled:opacity-40"
            >
              <SwitchCamera size={16} />
            </button>
          )}
        </>
      )}

      {!showVideo && (
        <div className="absolute inset-0 grid place-items-center px-6 text-center">
          {status === 'starting' ? (
            <div className="flex flex-col items-center gap-3 text-white/80">
              <Loader2 size={30} className="animate-spin text-teal-300" />
              <p className="text-xs font-semibold">Starting camera and loading the face model…</p>
              <p className="max-w-[240px] text-[10px] leading-4 text-white/45">First use may download the verified model files.</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <span className={`grid h-14 w-14 place-items-center rounded-2xl ${status === 'error' ? 'bg-rose-500/15 text-rose-300 ring-1 ring-inset ring-rose-400/30' : 'bg-teal-500/15 text-teal-200 ring-1 ring-inset ring-teal-300/25'}`}>
                {status === 'error' ? <AlertTriangle size={24} /> : <Camera size={24} />}
              </span>
              {status === 'error' ? (
                <>
                  <p className="max-w-[280px] text-[11px] font-semibold leading-5 text-rose-200">{error ?? 'The camera could not be started.'}</p>
                  <button type="button" onClick={onStart} disabled={busy} className="inline-flex h-9 items-center gap-2 rounded-lg bg-white/10 px-3 text-[11px] font-semibold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/15 disabled:opacity-50">
                    <RefreshCw size={13} /> Try again
                  </button>
                </>
              ) : (
                <>
                  <p className="max-w-[260px] text-[11px] leading-5 text-white/55">Use the front or back camera in good light. Keep the face inside the oval, then blink once when prompted. The image is processed on this device and is not stored.</p>
                  <button type="button" onClick={onStart} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-teal-500 to-teal-700 px-4 text-[11.5px] font-semibold text-white shadow-lg shadow-teal-950/40 transition hover:from-teal-400 hover:to-teal-600 disabled:opacity-50">
                    <Camera size={15} /> Start camera
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {progressPercent !== null && (status === 'starting' || (status === 'ready' && !ready)) && (
        <div className="absolute inset-x-0 bottom-0 bg-slate-950/80 px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-white/65">
            <span className="truncate">{progressLabel ?? 'Preparing face model'}</span>
            <span>{Math.round(progressPercent)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-300 transition-all duration-300" style={{ width: `${Math.max(2, Math.min(100, progressPercent))}%` }} />
          </div>
        </div>
      )}
    </div>

    {showVideo && (
      <div className="flex items-center gap-2 rounded-xl border border-slate-900/[0.06] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(19,23,46,.03)]">
        <Eye size={14} className="shrink-0 text-teal-600" />
        <p className="min-w-0 flex-1 text-[11px] font-semibold leading-4 text-slate-600">{instruction}</p>
        {liveness && (
          <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
            liveness.status === 'passed'
              ? 'bg-emerald-50 text-emerald-700'
              : liveness.status === 'waiting'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-slate-100 text-slate-500'
          }`}>
            {liveness.status === 'passed' ? 'Live' : liveness.status === 'waiting' ? 'Blink' : 'Checking'}
          </span>
        )}
      </div>
    )}
    </div>
  );
}
