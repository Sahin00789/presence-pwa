import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, MapPin, ScanFace, ShieldCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import type { AttendanceClockResult, AttendanceVerificationType, FaceEnrollmentStatus } from '../../../app/types';
import type { AssetProgress } from '../../shared/asset-manager/assetManager';
import { BiometricAssetCheckNotice } from '../../shared/asset-manager/BiometricAssetCheckNotice';
import { useBiometricAssetCheck } from '../../shared/asset-manager/useBiometricAssetCheck';
import { captureEnrollmentSamples, loadFacePipeline, videoReady, type FacePipeline } from '../../shared/face/faceEnrollment';
import { FaceCameraPreview } from '../../shared/face/FaceCameraPreview';
import { useBlinkLiveness } from '../../shared/face/useBlinkLiveness';
import { useCameraStream } from '../../shared/face/useCameraStream';
import { currentCoordinates, requestAttendanceChallenge, submitAttendanceClock } from '../../shared/face/attendanceApi';

function friendlyAssetName(id: string) {
  if (id === 'face_detection_yunet') return 'Face detector';
  if (id === 'face_recognition_sface') return 'Face recogniser';
  return id;
}

export function AttendanceVerificationDialog({
  organisationId,
  assignmentId,
  verificationType,
  shiftName,
  faceStatus,
  timeZone,
  onClose,
  onRecorded,
  onOpenBiometricAssets,
}: {
  organisationId: string;
  assignmentId: string;
  verificationType: AttendanceVerificationType;
  shiftName: string;
  faceStatus: FaceEnrollmentStatus;
  timeZone: string;
  onClose: () => void;
  onRecorded: () => Promise<void>;
  onOpenBiometricAssets?: () => void;
}) {
  const camera = useCameraStream();
  const assets = useBiometricAssetCheck();
  const pipelineRef = useRef<FacePipeline | null>(null);
  const [busy, setBusy] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [progressPercent, setProgressPercent] = useState<number | null>(null);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttendanceClockResult | null>(null);
  const autoVerifyRef = useRef(false);
  const liveness = useBlinkLiveness({
    videoRef: camera.videoRef,
    detector: modelReady ? pipelineRef.current?.detector ?? null : null,
    enabled: camera.status === 'ready' && modelReady && !busy && !result,
  });

  const faceReady = faceStatus === 'ENROLLED';
  const arrival = verificationType === 'ARRIVAL';

  async function start() {
    if (busy) return;
    autoVerifyRef.current = false;
    liveness.reset();
    setBusy(true);
    setError(null);
    try {
      const cameraPromise = camera.start();
      const pipelinePromise = loadFacePipeline((progress: AssetProgress) => {
        if (progress.phase === 'downloading') {
          setProgressPercent(progress.total > 0 ? (progress.received / progress.total) * 100 : null);
          setProgressLabel(`Downloading ${friendlyAssetName(progress.id).toLowerCase()}`);
        } else if (progress.phase === 'ready') {
          setProgressPercent(100);
          setProgressLabel(`${friendlyAssetName(progress.id)} ready`);
        } else if (progress.phase === 'error') {
          setProgressPercent(null);
          setProgressLabel(progress.error ?? 'Asset download failed');
        }
      });
      const [cameraOk, pipeline] = await Promise.all([cameraPromise, pipelinePromise]);
      if (!cameraOk) throw new Error(camera.error ?? 'The camera could not be started.');
      pipelineRef.current = pipeline;
      setModelReady(true);
      setProgressPercent(null);
      setProgressLabel(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The face camera could not be prepared.');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    const video = camera.videoRef.current;
    const pipeline = pipelineRef.current;
    if (!faceReady) {
      toast.error('Your face is not enrolled. Ask your owner to enroll it.');
      return;
    }
    if (!video || !pipeline || !videoReady(video)) {
      toast.error('Start the camera and wait for a clear preview first.');
      return;
    }
    if (!liveness.passed) {
      toast.error('Blink once to confirm you are a live person before verifying.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setStep('Getting one fresh location fix…');
      const location = await currentCoordinates();

      setStep('Preparing a secure verification check…');
      const challenge = await requestAttendanceChallenge({ organisationId, assignmentId, verificationType });

      setStep('Capturing and comparing your face…');
      const capture = await captureEnrollmentSamples(video, pipeline, {
        samples: 3,
        onProgress: (captured, total) => setStep(`Capturing sample ${captured} of ${total}…`),
      });

      setStep(arrival ? 'Recording your verified arrival…' : 'Recording your verified departure…');
      const recorded = await submitAttendanceClock({
        organisationId,
        assignmentId,
        verificationType,
        challengeNonce: challenge.nonce,
        embedding: capture.embedding,
        modelVersion: pipeline.modelVersion,
        embeddingVersion: pipeline.embeddingVersion,
        location,
        liveness: { blinkDetected: true, method: 'BLINK_v1' },
      });
      void onRecorded().catch(() => undefined);
      setResult(recorded);
      camera.stop();
      toast.success(arrival ? 'Arrival verified and recorded.' : 'Departure verified and recorded.');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Face verification failed.';
      setError(message);
      autoVerifyRef.current = false;
      toast.error(message);
    } finally {
      setBusy(false);
      setStep(null);
    }
  }

  useEffect(() => {
    if (!autoVerifyRef.current && !busy && !result && modelReady && camera.status === 'ready' && liveness.passed && (liveness.faceScore ?? 0) >= 0.7) {
      autoVerifyRef.current = true;
      void verify();
    }
  });

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => onClose(), 1400);
    return () => window.clearTimeout(timer);
  }, [result, onClose]);

  const fmtTime = (value: string | null) => value
    ? new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value))
    : '—';

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-end bg-slate-950/55 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="attendance-verification-title"
        className="animate-rise max-h-[96dvh] w-full overflow-y-auto overscroll-contain rounded-t-[20px] border border-white/70 bg-gradient-to-b from-white to-slate-50/60 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.6)] sm:max-h-[92dvh] sm:max-w-md sm:rounded-[20px] sm:p-5"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-50 to-teal-100/80 text-teal-700 shadow-sm ring-1 ring-inset ring-teal-200/70">
              <ScanFace size={20} />
            </span>
            <div>
              <h2 id="attendance-verification-title" className="font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">
                {arrival ? 'Verify & arrive' : 'Verify & depart'}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">{shiftName}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close verification"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        {result ? (
          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-5 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-inset ring-emerald-200/70"><CheckCircle2 size={24} /></span>
            <strong className="mt-3 block text-sm font-semibold text-emerald-900">{arrival ? 'Arrival recorded' : 'Departure recorded'}</strong>
            <p className="mt-1 text-[11px] leading-5 text-emerald-700/80">
              {arrival ? `Arrived at ${fmtTime(result.attendance.clockInAt)}.` : `Departed at ${fmtTime(result.attendance.clockOutAt)}.`} Face match {Math.round(result.verification.faceMatchScore * 100)}% · {result.verification.distanceMeters} m from premises.
            </p>
            <button type="button" onClick={onClose} className="btn-primary mt-4 h-10 px-5 text-xs">Done</button>
          </div>
        ) : !faceReady ? (
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-5 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-white text-amber-600 shadow-sm ring-1 ring-inset ring-amber-200/70"><AlertTriangle size={23} /></span>
            <strong className="mt-3 block text-sm font-semibold text-amber-900">Face enrollment required</strong>
            <p className="mt-1 text-[11px] leading-5 text-amber-800/80">Your owner must enroll your face before you can record arrival or departure. The previous attendance state has not changed.</p>
            <button type="button" onClick={onClose} className="btn-ghost mt-4 h-10 px-5 text-xs">Close</button>
          </div>
        ) : assets.state.status !== 'ready' ? (
          <BiometricAssetCheckNotice
            state={assets.state}
            title="Biometric models not downloaded"
            detail={`The face detector and recogniser must be downloaded and verified on this device before you can ${arrival ? 'record arrival' : 'record departure'}.`}
            onOpenAssets={onOpenBiometricAssets
              ? () => {
                onClose();
                onOpenBiometricAssets();
              }
              : undefined}
            onRetry={() => void assets.recheck()}
          />
        ) : (
          <>
            <FaceCameraPreview
              videoRef={camera.videoRef}
              status={camera.status}
              error={camera.error}
              ready={modelReady && camera.status === 'ready'}
              busy={busy}
              progressLabel={progressLabel}
              progressPercent={progressPercent}
              onStart={() => void start()}
              onSwitchCamera={() => {
                autoVerifyRef.current = false;
                liveness.reset();
                void camera.switchCamera();
              }}
              facingMode={camera.facingMode}
              instruction={busy ? 'Hold still while we verify your face.' : liveness.instruction}
              liveness={!busy && liveness.status !== 'idle' ? {
                status: liveness.status,
                label: liveness.status === 'passed'
                  ? 'Liveness confirmed'
                  : liveness.status === 'waiting'
                    ? 'Blink to verify'
                    : 'Checking liveness',
              } : undefined}
              faceScore={camera.status === 'ready' && modelReady ? liveness.faceScore : null}
            />

            {!busy && modelReady && camera.status === 'ready' && liveness.status !== 'passed' && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  autoVerifyRef.current = false;
                  liveness.reset();
                }}
                className="mt-2 text-[10px] font-semibold text-teal-700 underline-offset-2 hover:underline"
              >
                Restart blink check
              </button>
            )}

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-teal-50/70 px-3 py-2.5 text-[10.5px] leading-5 text-teal-800 ring-1 ring-inset ring-teal-200/60">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" />
              <span>Face verification, blink liveness, and one foreground location fix are required. The camera video is processed on this device and is never stored.</span>
            </div>

            {step && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-[11px] font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200/60">
                <Loader2 size={14} className="animate-spin" /> {step}
              </div>
            )}
            {error && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-medium leading-5 text-rose-700 ring-1 ring-inset ring-rose-200/60">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <span className="min-w-0 flex-1">{error}</span>
                {!modelReady && camera.status === 'ready' && !busy && (
                  <button type="button" onClick={() => void start()} className="shrink-0 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                    Retry
                  </button>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] pt-4 sm:flex-row sm:justify-between sm:items-center">
              <button type="button" disabled={busy} onClick={onClose} className="btn-ghost h-10 px-4 text-sm">Cancel</button>
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1 text-[10px] text-slate-400 sm:inline-flex"><MapPin size={11} /> Location required</span>
                <button
                  type="button"
                  disabled={busy || !modelReady || camera.status !== 'ready' || !liveness.passed}
                  onClick={() => void verify()}
                  className="btn-primary h-10 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy && step ? <Loader2 size={15} className="animate-spin" /> : <ScanFace size={15} />}
                  {arrival ? 'Verify & clock in' : 'Verify & clock out'}
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
