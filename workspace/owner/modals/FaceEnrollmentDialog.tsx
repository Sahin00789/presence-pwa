import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Loader2, ScanFace, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import type { FaceEnrollmentStatus } from '../../../app/types';
import { fetchBiometricManifest, type AssetProgress } from '../../shared/asset-manager/assetManager';
import { BiometricAssetCheckNotice } from '../../shared/asset-manager/BiometricAssetCheckNotice';
import { useBiometricAssetCheck } from '../../shared/asset-manager/useBiometricAssetCheck';
import { loadFacePipeline, captureEnrollmentSamples, videoReady, type FacePipeline } from '../../shared/face/faceEnrollment';
import { FaceCameraPreview } from '../../shared/face/FaceCameraPreview';
import { useBlinkLiveness } from '../../shared/face/useBlinkLiveness';
import { useCameraStream } from '../../shared/face/useCameraStream';
import type { EmployeeFormRecord } from './EmployeeFormDialog';

type FaceEnrollmentState = {
  status: FaceEnrollmentStatus;
  enrolledAt: string | null;
  lastVerifiedAt: string | null;
  modelVersion: string | null;
  embeddingVersion: string | null;
};

const statusLabels: Record<FaceEnrollmentStatus, string> = {
  NOT_ENROLLED: 'Not enrolled',
  PENDING: 'Pending',
  ENROLLED: 'Enrolled',
  RE_ENROLLMENT_REQUIRED: 'Re-enrollment required',
  DISABLED: 'Disabled',
};

function friendlyAssetName(id: string) {
  if (id === 'face_detection_yunet') return 'Face detector';
  if (id === 'face_recognition_sface') return 'Face recogniser';
  return id;
}

export function FaceEnrollmentDialog({
  employee,
  onClose,
  onEnrolled,
  onOpenBiometricAssets,
}: {
  employee: EmployeeFormRecord;
  onClose: () => void;
  onEnrolled: () => Promise<void>;
  onOpenBiometricAssets?: () => void;
}) {
  const queryClient = useQueryClient();
  const assets = useBiometricAssetCheck();
  const faceQuery = useQuery({
    queryKey: queryKeys.ownerEmployeeFace(employee.id),
    queryFn: () => api<FaceEnrollmentState>(`/employees/${employee.id}/face`),
  });
  const face = faceQuery.data;
  const camera = useCameraStream();
  const pipelineRef = useRef<FacePipeline | null>(null);
  const [busy, setBusy] = useState(false);
  const [progressPercent, setProgressPercent] = useState<number | null>(null);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const [captureLabel, setCaptureLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const autoEnrollRef = useRef(false);
  const liveness = useBlinkLiveness({
    videoRef: camera.videoRef,
    detector: modelReady ? pipelineRef.current?.detector ?? null : null,
    enabled: camera.status === 'ready' && modelReady && !busy && !completed,
  });

  async function start() {
    if (busy) return;
    autoEnrollRef.current = false;
    liveness.reset();
    setBusy(true);
    setError(null);
    setCaptureLabel(null);
    try {
      const manifest = await fetchBiometricManifest();
      if (manifest.status !== 'ready') throw new Error('Face models are not published. Ask your administrator to configure the biometric manifest.');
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

  async function enroll() {
    const video = camera.videoRef.current;
    const pipeline = pipelineRef.current;
    if (!video || !pipeline || !videoReady(video)) {
      toast.error('Start the camera and wait for a clear preview first.');
      return;
    }
    if (!liveness.passed) {
      toast.error('Ask the employee to blink once so we can confirm they are live.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setCaptureLabel('Capturing three clear samples…');
      const capture = await captureEnrollmentSamples(video, pipeline, {
        samples: 3,
        onProgress: (captured, total) => setCaptureLabel(`Capturing sample ${captured} of ${total}…`),
      });
      setCaptureLabel('Saving the numerical face template…');
      await api(`/employees/${employee.id}/face`, {
        method: 'POST',
        body: JSON.stringify({
          embedding: capture.embedding,
          modelVersion: pipeline.modelVersion,
          embeddingVersion: pipeline.embeddingVersion,
          liveness: { blinkDetected: true, method: 'BLINK_v1' },
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEmployeeFace(employee.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
      ]);
      void onEnrolled().catch(() => undefined);
      toast.success(`Face enrolled for ${employee.fullName}.`);
      camera.stop();
      setCompleted(true);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Face enrollment failed.';
      setError(message);
      autoEnrollRef.current = false;
      toast.error(message);
    } finally {
      setBusy(false);
      setCaptureLabel(null);
    }
  }

  useEffect(() => {
    if (!autoEnrollRef.current && !busy && !completed && modelReady && camera.status === 'ready' && liveness.passed && (liveness.faceScore ?? 0) >= 0.7) {
      autoEnrollRef.current = true;
      void enroll();
    }
  });

  useEffect(() => {
    if (!completed) return;
    const timer = window.setTimeout(() => onClose(), 1400);
    return () => window.clearTimeout(timer);
  }, [completed, onClose]);

  const enrolled = face?.status === 'ENROLLED';
  const statusLabel = face ? statusLabels[face.status] : 'Loading';
  const fmtDateTime = (value: string | null) => value
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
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
        aria-labelledby="face-enrollment-title"
        className="animate-rise max-h-[96dvh] w-full overflow-y-auto overscroll-contain rounded-t-[20px] border border-white/70 bg-gradient-to-b from-white to-slate-50/60 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.6)] sm:max-h-[92dvh] sm:max-w-lg sm:rounded-[20px] sm:p-5"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-50 to-teal-100/80 text-teal-700 shadow-sm ring-1 ring-inset ring-teal-200/70">
              <ScanFace size={20} />
            </span>
            <div>
              <h2 id="face-enrollment-title" className="font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">{enrolled || face?.status === 'RE_ENROLLMENT_REQUIRED' ? 'Re-enroll employee face' : 'Enroll employee face'}</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">{employee.fullName} · {employee.employeeCode}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close enrollment"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mb-4 grid gap-2 rounded-xl border border-slate-900/[0.06] bg-white px-3 py-3 text-[11px] shadow-[0_1px_2px_rgba(19,23,46,.03)] sm:grid-cols-2 sm:gap-x-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Enrollment status</span>
            <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${enrolled ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/70' : 'bg-amber-50 text-amber-700 ring-amber-200/70'}`}>
              <span className="h-1.5 w-1.5 rounded-[2px] bg-current opacity-80" /> {statusLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Enrolled on</span>
            <span className="font-medium text-slate-700">{fmtDateTime(face?.enrolledAt ?? null)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Last verified</span>
            <span className="font-medium text-slate-700">{fmtDateTime(face?.lastVerifiedAt ?? null)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Face score</span>
            <span className="font-medium text-slate-700">{typeof liveness.faceScore === 'number' ? `${Math.round(liveness.faceScore * 100)}%` : '-'}</span>
          </div>
        </div>

        {completed ? (
          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-5 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-inset ring-emerald-200/70"><CheckCircle2 size={24} /></span>
            <strong className="mt-3 block text-sm font-semibold text-emerald-900">Face enrollment complete</strong>
            <p className="mt-1 text-[11px] leading-5 text-emerald-700/80">{employee.fullName} can now verify their face for arrival and departure.</p>
            <button type="button" onClick={onClose} className="btn-primary mt-4 h-10 px-5 text-xs">Done</button>
          </div>
        ) : (
          <>
            {faceQuery.isError ? (
              <div className="rounded-xl border border-rose-200/70 bg-rose-50 px-4 py-6 text-center">
                <AlertTriangle size={20} className="mx-auto text-rose-500" />
                <p className="mt-2 text-[11px] font-medium leading-5 text-rose-700">
                  {faceQuery.error instanceof Error ? faceQuery.error.message : 'Could not load the face enrollment status.'}
                </p>
                <button type="button" onClick={() => void faceQuery.refetch()} className="btn-ghost mt-3 h-9 px-4 text-[11px]">Try again</button>
              </div>
            ) : !face || faceQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-8 text-[11px] text-slate-500">
                <Loader2 size={16} className="animate-spin" /> Loading face enrollment status…
              </div>
            ) : assets.state.status !== 'ready' ? (
              <BiometricAssetCheckNotice
                state={assets.state}
                title="Biometric models not downloaded"
                detail="The face detector and recogniser must be downloaded and verified on this device before an employee face can be enrolled."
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
                    autoEnrollRef.current = false;
                    liveness.reset();
                    void camera.switchCamera();
                  }}
                  facingMode={camera.facingMode}
                  instruction={busy ? 'Hold still while we capture the face samples.' : liveness.instruction}
                  liveness={!busy && liveness.status !== 'idle' ? {
                    status: liveness.status,
                    label: liveness.status === 'passed'
                      ? 'Liveness confirmed'
                      : liveness.status === 'waiting'
                        ? 'Ask employee to blink'
                        : 'Checking liveness',
                  } : undefined}
                  faceScore={camera.status === 'ready' && modelReady ? liveness.faceScore : null}
                />

                {!busy && modelReady && camera.status === 'ready' && liveness.status !== 'passed' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      autoEnrollRef.current = false;
                      liveness.reset();
                    }}
                    className="mt-2 text-[10px] font-semibold text-teal-700 underline-offset-2 hover:underline"
                  >
                    Restart blink check
                  </button>
                )}

                {captureLabel && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2 text-[11px] font-semibold text-teal-800 ring-1 ring-inset ring-teal-200/60">
                    <Loader2 size={14} className="animate-spin" /> {captureLabel}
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

                <div className="mt-4 flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] pt-4 sm:flex-row sm:justify-end">
                  <button type="button" disabled={busy} onClick={onClose} className="btn-ghost h-10 px-4 text-sm">Cancel</button>
                  <button
                    type="button"
                    disabled={busy || !modelReady || camera.status !== 'ready' || !liveness.passed}
                    onClick={() => void enroll()}
                    className="btn-primary h-10 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy && captureLabel ? <Loader2 size={15} className="animate-spin" /> : <ScanFace size={15} />}
                    {enrolled ? 'Re-enroll face' : 'Capture & enroll face'}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
