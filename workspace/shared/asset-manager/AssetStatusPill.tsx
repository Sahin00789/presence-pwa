import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, CloudDownload, Loader2, RefreshCw, ShieldCheck, X } from 'lucide-react';
import {
  ensureBiometricAsset,
  ensureManifestAsset,
  fetchBiometricManifest,
  isAssetCached,
  subscribeAssetProgress,
  type AssetProgress,
  type BiometricAsset,
  type BiometricManifest,
} from './assetManager';

type AssetPhase = 'pending' | 'downloading' | 'ready' | 'error';

type AssetView = {
  id: string;
  version: string;
  fileSize: number;
  phase: AssetPhase;
  received: number;
  total: number;
  attempt: number;
  error?: string;
};

type PillTone = 'danger' | 'brand' | 'success' | 'neutral';

const pillTones: Record<PillTone, string> = {
  danger: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
  brand: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  neutral: 'border-slate-900/[0.06] bg-white/70 text-slate-500 hover:bg-white hover:text-slate-700',
};

const summaryTones: Record<PillTone, string> = {
  danger: 'border-rose-200 bg-rose-50 text-rose-800',
  brand: 'border-indigo-200 bg-indigo-50 text-indigo-900',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  neutral: 'border-slate-200 bg-slate-50 text-slate-700',
};

const phaseLabels: Record<AssetPhase, string> = {
  pending: 'Pending',
  downloading: 'Loading',
  ready: 'Ready',
  error: 'Failed',
};

const phaseText: Record<AssetPhase, string> = {
  pending: 'text-slate-400',
  downloading: 'text-indigo-600',
  ready: 'text-emerald-600',
  error: 'text-rose-600',
};

const phaseIconTones: Record<AssetPhase, string> = {
  pending: 'bg-slate-50 text-slate-400 ring-slate-200/70',
  downloading: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
  ready: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  error: 'bg-rose-50 text-rose-600 ring-rose-100',
};

const phaseBars: Record<AssetPhase, string> = {
  pending: 'bg-slate-300',
  downloading: 'bg-indigo-500',
  ready: 'bg-emerald-500',
  error: 'bg-rose-500',
};

const assetLabels: Record<string, string> = {
  face_detection_yunet: 'Face detection',
  face_recognition_sface: 'Face recognition',
};

const assetModels: Record<string, string> = {
  face_detection_yunet: 'YuNet',
  face_recognition_sface: 'SFace',
};

function assetLabel(id: string) {
  return assetLabels[id] ?? id.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function progressPercent(view: Pick<AssetView, 'received' | 'total'>) {
  if (!view.total) return 0;
  return Math.min(100, Math.max(0, Math.round((view.received / view.total) * 100)));
}

function mergeProgress(current: Record<string, AssetView>, progress: AssetProgress): Record<string, AssetView> {
  const previous = current[progress.id];
  return {
    ...current,
    [progress.id]: {
      id: progress.id,
      version: previous?.version ?? '',
      fileSize: previous?.fileSize || progress.total,
      phase: progress.phase,
      received: progress.received,
      total: progress.total || previous?.total || previous?.fileSize || 0,
      attempt: progress.attempt ?? previous?.attempt ?? 0,
      error: progress.phase === 'error' ? progress.error ?? previous?.error ?? 'Download or verification failed.' : undefined,
    },
  };
}

function seedAssets(current: Record<string, AssetView>, assets: BiometricAsset[], cachedIds: Set<string>): Record<string, AssetView> {
  const next = { ...current };
  for (const asset of assets) {
    const previous = next[asset.id];
    if (!previous) {
      const ready = cachedIds.has(asset.id);
      next[asset.id] = {
        id: asset.id,
        version: asset.version,
        fileSize: asset.fileSize,
        phase: ready ? 'ready' : 'pending',
        received: ready ? asset.fileSize : 0,
        total: asset.fileSize,
        attempt: 0,
      };
      continue;
    }
    if (cachedIds.has(asset.id) && previous.phase !== 'downloading') {
      next[asset.id] = {
        ...previous,
        version: previous.version || asset.version,
        fileSize: asset.fileSize || previous.fileSize,
        total: asset.fileSize || previous.total,
        phase: 'ready',
        received: asset.fileSize,
        error: undefined,
      };
      continue;
    }
    next[asset.id] = {
      ...previous,
      version: previous.version || asset.version,
      fileSize: asset.fileSize || previous.fileSize,
      total: asset.fileSize || previous.total,
    };
  }
  return next;
}

export function AssetStatusPill() {
  const [open, setOpen] = useState(false);
  const [manifest, setManifest] = useState<BiometricManifest | null>(null);
  const [manifestLoading, setManifestLoading] = useState(true);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [items, setItems] = useState<Record<string, AssetView>>({});
  const [retrying, setRetrying] = useState<Record<string, boolean>>({});
  const [starting, setStarting] = useState(false);

  useEffect(
    () =>
      subscribeAssetProgress((progress) => {
        setItems((current) => mergeProgress(current, progress));
      }),
    [],
  );

  const load = useCallback(async () => {
    setManifestLoading(true);
    setManifestError(null);
    try {
      const next = await fetchBiometricManifest();
      setManifest(next);
      const cachedIds = new Set<string>();
      await Promise.all(
        next.assets.map(async (asset) => {
          if (await isAssetCached(asset)) cachedIds.add(asset.id);
        }),
      );
      setItems((current) => seedAssets(current, next.assets, cachedIds));
    } catch (error) {
      setManifestError(error instanceof Error ? error.message : 'Could not load asset status.');
    } finally {
      setManifestLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const assets = useMemo(() => Object.values(items).sort((left, right) => left.id.localeCompare(right.id)), [items]);
  const downloading = assets.filter((asset) => asset.phase === 'downloading');
  const failed = assets.filter((asset) => asset.phase === 'error');
  const ready = assets.filter((asset) => asset.phase === 'ready');
  const totalBytes = assets.reduce((sum, asset) => sum + (asset.total || asset.fileSize || 0), 0);
  const receivedBytes = assets.reduce((sum, asset) => sum + (asset.phase === 'ready' ? asset.total || asset.fileSize : asset.received), 0);
  const percent = totalBytes ? Math.min(100, Math.round((receivedBytes / totalBytes) * 100)) : 0;
  const allReady = assets.length > 0 && ready.length === assets.length;
  const hasError = failed.length > 0 || Boolean(manifestError);
  const isDownloading = downloading.length > 0;
  const assetById = useMemo(() => new Map((manifest?.assets ?? []).map((asset) => [asset.id, asset])), [manifest]);
  const summaryBarTone = hasError ? 'bg-rose-500' : allReady ? 'bg-emerald-500' : isDownloading ? 'bg-indigo-500' : 'bg-slate-400';
  const missing = assets.filter((asset) => asset.phase !== 'ready');
  const canDownload = manifest?.status === 'ready' && missing.length > 0;
  const allMissingFailed = missing.length > 0 && failed.length === missing.length;

  const tone: PillTone = hasError ? 'danger' : isDownloading ? 'brand' : allReady ? 'success' : 'neutral';
  const pillLabel = hasError
    ? failed.length > 1
      ? `${failed.length} errors`
      : 'Asset error'
    : isDownloading
      ? `${percent}%`
      : allReady
        ? 'Ready'
        : assets.length
          ? `${ready.length}/${assets.length}`
          : 'Assets';
  const pillAria = hasError
    ? `Biometric assets: ${failed.length || 1} failed. Open asset status.`
    : isDownloading
      ? `Biometric assets downloading, ${percent} percent. Open asset status.`
      : allReady
        ? 'Biometric assets ready on this device. Open asset status.'
        : assets.length
          ? `Biometric assets: ${ready.length} of ${assets.length} ready. Open asset status.`
          : 'Biometric assets. Open asset status.';

  const summary = (() => {
    if (manifestError) {
      return {
        tone: 'danger' as PillTone,
        icon: <AlertCircle size={18} />,
        title: 'Could not load asset status',
        detail: manifestError,
      };
    }
    if (hasError) {
      return {
        tone: 'danger' as PillTone,
        icon: <AlertCircle size={18} />,
        title: failed.length > 1 ? `${failed.length} assets need attention` : 'An asset needs attention',
        detail:
          failed.length === 1 && failed[0].error
            ? failed[0].error
            : 'Downloads failed or failed integrity checks. Retry them below.',
      };
    }
    if (isDownloading) {
      return {
        tone: 'brand' as PillTone,
        icon: <Loader2 size={18} className="animate-spin" />,
        title: 'Downloading biometric assets',
        detail: 'Keep this tab open while the models download and verify.',
      };
    }
    if (allReady) {
      return {
        tone: 'success' as PillTone,
        icon: <ShieldCheck size={18} />,
        title: 'All models are ready',
        detail: `${assets.length} verified ${assets.length === 1 ? 'asset' : 'assets'} · ${formatBytes(totalBytes)} stored on this device.`,
      };
    }
    if (manifestLoading && !assets.length) {
      return {
        tone: 'neutral' as PillTone,
        icon: <Loader2 size={18} className="animate-spin" />,
        title: 'Checking on-device assets',
        detail: 'Reading the asset manifest and local cache.',
      };
    }
    if (!assets.length) {
      return {
        tone: 'neutral' as PillTone,
        icon: <CloudDownload size={18} />,
        title: manifest?.status === 'disabled' ? 'Biometric assets are disabled' : 'No biometric assets configured',
        detail:
          manifest?.status === 'unconfigured'
            ? 'The server manifest is still unconfigured. Assets will appear here after it is published.'
            : 'Models will appear here once the biometric flow requests them.',
      };
    }
    return {
      tone: 'neutral' as PillTone,
      icon: <CloudDownload size={18} />,
      title: `${ready.length} of ${assets.length} models ready`,
      detail: 'Download them now, or they will download automatically when a biometric flow needs them.',
    };
  })();

  const retry = async (asset: BiometricAsset) => {
    setRetrying((current) => ({ ...current, [asset.id]: true }));
    try {
      await ensureBiometricAsset(asset);
    } catch {
      // The progress listener records the failed phase; the row shows it.
    } finally {
      setRetrying((current) => ({ ...current, [asset.id]: false }));
    }
  };

  const downloadRemaining = async () => {
    if (!manifest || manifest.status !== 'ready' || starting) return;
    setStarting(true);
    try {
      for (const asset of manifest.assets) {
        if (items[asset.id]?.phase === 'ready') continue;
        try {
          await ensureManifestAsset(manifest, asset.id);
        } catch {
          // The progress listener records the failed phase; keep going with the rest.
        }
      }
    } finally {
      setStarting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={pillAria}
        title={pillAria}
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border text-[10px] font-semibold shadow-[0_1px_2px_rgba(19,23,46,.05)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60 lg:w-auto lg:justify-start lg:px-2.5 ${pillTones[tone]}`}
      >
        {hasError ? (
          <AlertCircle size={13} />
        ) : isDownloading ? (
          <Loader2 size={13} className="animate-spin" />
        ) : allReady ? (
          <CheckCircle2 size={13} />
        ) : manifestLoading && !assets.length ? (
          <Loader2 size={13} className="animate-spin" />
        ) : (
          <CloudDownload size={13} />
        )}
        <span className="hidden whitespace-nowrap lg:inline">{pillLabel}</span>
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className="fixed inset-0 z-[100] grid place-items-end bg-slate-950/60 p-0 backdrop-blur-sm lg:place-items-center lg:p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setOpen(false);
              }}
            >
              <motion.section
                role="dialog"
                aria-modal="true"
                aria-labelledby="asset-status-title"
                className="max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] lg:max-w-md lg:rounded-[18px]"
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              >
                <header className="flex items-start justify-between border-b border-slate-900/[0.06] bg-gradient-to-r from-indigo-50/50 to-transparent px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/25 ring-1 ring-inset ring-white/15">
                      <CloudDownload size={20} />
                    </span>
                    <div>
                      <p className="eyebrow text-indigo-500">On-device models</p>
                      <h2 id="asset-status-title" className="mt-0.5 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">
                        Biometric assets
                      </h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void load()}
                      disabled={manifestLoading}
                      aria-label="Refresh asset status"
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40"
                    >
                      <RefreshCw size={16} className={manifestLoading ? 'animate-spin' : ''} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close asset status"
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X size={17} />
                    </button>
                  </div>
                </header>

                <div className="p-4">
                  <div className={`rounded-xl border p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.5)] ${summaryTones[summary.tone]}`}>
                    <div className="flex gap-3">
                      <span className="mt-0.5 shrink-0">{summary.icon}</span>
                      <div className="min-w-0 flex-1">
                        <strong className="block text-[12px] font-semibold">{summary.title}</strong>
                        <p className="mt-1 text-[10.5px] leading-5 opacity-80">{summary.detail}</p>
                        {assets.length > 0 && (
                          <div className="mt-2.5">
                            <div
                              role="progressbar"
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={percent}
                              className="h-1.5 overflow-hidden rounded-full bg-white/70"
                            >
                              <div className={`h-full rounded-full transition-[width] duration-300 ${summaryBarTone}`} style={{ width: `${percent}%` }} />
                            </div>
                            <div className="mt-1 flex items-center justify-between gap-3 text-[9px] opacity-70">
                              <span>{allReady ? 'Verified' : `${percent}%`}</span>
                              <span>{formatBytes(receivedBytes)} of {formatBytes(totalBytes)}</span>
                            </div>
                          </div>
                        )}
                        {canDownload && (
                          <button
                            type="button"
                            onClick={() => void downloadRemaining()}
                            disabled={starting || isDownloading}
                            className="btn-primary mt-3 h-8 px-3 text-[10px]"
                          >
                            {starting || isDownloading ? <Loader2 size={12} className="animate-spin" /> : <CloudDownload size={12} />}
                            {starting || isDownloading
                              ? 'Downloading…'
                              : allMissingFailed
                                ? `Retry ${failed.length} failed ${failed.length === 1 ? 'model' : 'models'}`
                                : `Download ${missing.length} ${missing.length === 1 ? 'model' : 'models'}`}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {assets.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {assets.map((asset) => {
                        const meta = assetById.get(asset.id);
                        const assetPercent = progressPercent(asset);
                        return (
                          <div key={asset.id} className="rounded-xl border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/40 p-3 shadow-[0_1px_2px_rgba(19,23,46,.03)]">
                            <div className="flex items-start gap-3">
                              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${phaseIconTones[asset.phase]}`}>
                                {asset.phase === 'ready' ? (
                                  <CheckCircle2 size={16} />
                                ) : asset.phase === 'downloading' ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : asset.phase === 'error' ? (
                                  <AlertCircle size={16} />
                                ) : (
                                  <CloudDownload size={16} />
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <strong className="truncate text-[12px] font-semibold text-slate-900">{assetLabel(asset.id)}</strong>
                                  <span className={`shrink-0 text-[9px] font-bold uppercase tracking-[0.12em] ${phaseText[asset.phase]}`}>
                                    {phaseLabels[asset.phase]}
                                  </span>
                                </div>
                                <div className="mt-0.5 truncate text-[10px] text-slate-400">
                                  {assetModels[asset.id] ? `${assetModels[asset.id]} · ` : ''}
                                  {asset.version || 'unversioned'} · {formatBytes(asset.fileSize || asset.total)}
                                </div>
                                <div className="mt-2">
                                  <div
                                    role="progressbar"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={assetPercent}
                                    className="h-1.5 overflow-hidden rounded-full bg-slate-100"
                                  >
                                    <div
                                      className={`h-full rounded-full transition-[width] duration-300 ${phaseBars[asset.phase]}`}
                                      style={{ width: `${assetPercent}%` }}
                                    />
                                  </div>
                                  <div className="mt-1 flex items-center justify-between gap-3 text-[9px]">
                                    <span className={phaseText[asset.phase]}>
                                      {asset.phase === 'ready' ? 'Verified' : asset.phase === 'error' ? 'Failed' : `${assetPercent}%`}
                                    </span>
                                    <span className="text-slate-400">
                                      {asset.phase !== 'error' && asset.attempt > 1 ? `Attempt ${asset.attempt} · ` : ''}
                                      {formatBytes(asset.received)} of {formatBytes(asset.total)}
                                    </span>
                                  </div>
                                </div>
                                {asset.phase === 'error' && (
                                  <div className="mt-2 rounded-xl border border-rose-100 bg-rose-50/70 px-2.5 py-2">
                                    <p className="break-words text-[10px] leading-4 text-rose-700">
                                      {asset.error ?? 'Download or verification failed.'}
                                    </p>
                                    <div className="mt-1.5 flex items-center justify-between gap-2">
                                      <span className="text-[9px] font-medium text-rose-500">
                                        {asset.attempt > 0 ? `Attempt ${asset.attempt}` : 'Not downloaded'}
                                      </span>
                                      {meta && (
                                        <button
                                          type="button"
                                          onClick={() => void retry(meta)}
                                          disabled={retrying[asset.id]}
                                          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 text-[9px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                                        >
                                          {retrying[asset.id] ? <Loader2 size={11} className="animate-spin" /> : <RefreshCw size={11} />}
                                          Retry
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="mt-4 flex gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-[10px] leading-4 text-slate-500">
                    <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                    Models are verified against their pinned SHA-256 before they are stored on this device.
                  </p>
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
