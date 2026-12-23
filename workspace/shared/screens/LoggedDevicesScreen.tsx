import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, Clock3, Globe2, Loader2, LogOut, Monitor, MonitorSmartphone, RefreshCw, ShieldCheck, Smartphone, Tablet, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import type { LoggedDevice } from '../../../app/types';
import { Badge, PageHeader, RefreshButton } from '../Components';

type DeviceKind = 'mobile' | 'tablet' | 'desktop';

function deviceKind(userAgent: string | null): DeviceKind {
  if (!userAgent) return 'desktop';
  if (/iPad|Tablet/i.test(userAgent)) return 'tablet';
  if (/Mobi|Android|iPhone|iPod/i.test(userAgent)) return 'mobile';
  return 'desktop';
}

function deviceLabel(userAgent: string | null) {
  if (!userAgent) return 'Unknown device';
  const browser =
    /Edg\//.test(userAgent) ? 'Edge'
      : /OPR\//.test(userAgent) ? 'Opera'
        : /Firefox\//.test(userAgent) || /FxiOS\//.test(userAgent) ? 'Firefox'
          : /Chrome\//.test(userAgent) || /CriOS\//.test(userAgent) ? 'Chrome'
            : /Safari\//.test(userAgent) ? 'Safari'
              : 'Browser';
  const platform =
    /Windows/i.test(userAgent) ? 'Windows'
      : /Android/i.test(userAgent) ? 'Android'
        : /iPhone|iPad|iPod/i.test(userAgent) ? 'iOS'
          : /Mac OS X|Macintosh/i.test(userAgent) ? 'macOS'
            : /CrOS/i.test(userAgent) ? 'ChromeOS'
              : /Linux/i.test(userAgent) ? 'Linux'
                : 'Unknown OS';
  return `${browser} on ${platform}`;
}

function relativeTime(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return 'unknown';
  const diff = Math.max(0, Date.now() - then);
  if (diff < 60_000) return 'just now';
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(then));
}

function DeviceGlyph({ userAgent, size = 18 }: { userAgent: string | null; size?: number }) {
  const kind = deviceKind(userAgent);
  if (kind === 'mobile') return <Smartphone size={size} />;
  if (kind === 'tablet') return <Tablet size={size} />;
  return <Monitor size={size} />;
}

function useLoggedSessions() {
  const query = useQuery({
    queryKey: queryKeys.loggedDevices,
    queryFn: () => api<LoggedDevice[]>('/auth/sessions'),
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const devices = query.data ?? [];
  const current = devices.find(device => device.current) ?? null;
  const others = devices.filter(device => !device.current);
  return { query, devices, current, others };
}

function useSessionRevoker() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirmDevice, setConfirmDevice] = useState<LoggedDevice | null>(null);
  const [confirmOthers, setConfirmOthers] = useState(false);

  async function revoke(device: LoggedDevice) {
    setBusy(true);
    try {
      await api(`/auth/sessions/${device.id}`, { method: 'DELETE' });
      toast.success(`${deviceLabel(device.userAgent)} signed out.`);
      setConfirmDevice(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.loggedDevices });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign out that device.');
    } finally {
      setBusy(false);
    }
  }

  async function revokeOthers() {
    setBusy(true);
    try {
      const result = await api<{ revoked: number }>('/auth/sessions/revoke-others', { method: 'POST' });
      toast.success(result.revoked ? `${result.revoked} other device${result.revoked === 1 ? '' : 's'} signed out.` : 'No other devices were signed in.');
      setConfirmOthers(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.loggedDevices });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign out the other devices.');
    } finally {
      setBusy(false);
    }
  }

  return { busy, confirmDevice, setConfirmDevice, confirmOthers, setConfirmOthers, revoke, revokeOthers };
}

type Revoker = ReturnType<typeof useSessionRevoker>;

/** Compact current-device row used on the profile page and inside the dialog. */
function CurrentDeviceRow({ device, loading }: { device: LoggedDevice | null; loading: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-emerald-200/70 bg-gradient-to-r from-emerald-50/80 via-white to-white p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-emerald-700 shadow-sm ring-1 ring-inset ring-emerald-100">
        <DeviceGlyph userAgent={device?.userAgent ?? null} size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] font-semibold text-slate-900">
          {loading ? 'Checking this browser…' : device ? deviceLabel(device.userAgent) : 'This browser'}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500">
          <span className="inline-flex items-center gap-1"><Globe2 size={10} className="text-slate-400" /> {device?.ipAddress || 'IP unavailable'}</span>
          {device && <span className="inline-flex items-center gap-1"><Clock3 size={10} className="text-slate-400" /> Active {relativeTime(device.lastUsedAt)}</span>}
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Current
      </span>
    </div>
  );
}

/** Small summary card shown on the owner profile page. */
export function CurrentDeviceSummary() {
  const { current, query } = useLoggedSessions();
  return <CurrentDeviceRow device={current} loading={query.isLoading} />;
}

function SessionDialogs({ revoker, otherCount }: { revoker: Revoker; otherCount: number }) {
  return (
    <>
      <AnimatePresence>
        {revoker.confirmDevice && (
          <RevokeDialog
            eyebrow="Device · Sign out"
            title="Sign out this device?"
            detail={<>This will end the session for <strong className="font-semibold text-slate-700">{deviceLabel(revoker.confirmDevice.userAgent)}</strong> ({revoker.confirmDevice.ipAddress || 'unknown IP'}). That device will need to sign in again.</>}
            confirmLabel="Sign out device"
            busy={revoker.busy}
            onCancel={() => revoker.setConfirmDevice(null)}
            onConfirm={() => void revoker.revoke(revoker.confirmDevice!)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {revoker.confirmOthers && (
          <RevokeDialog
            eyebrow="Sessions · Sign out"
            title="Sign out all other devices?"
            detail={otherCount ? <>This will end {otherCount} other session{otherCount === 1 ? '' : 's'}. Your current device stays signed in.</> : 'There are no other sessions to sign out.'}
            confirmLabel="Sign out others"
            busy={revoker.busy}
            onCancel={() => revoker.setConfirmOthers(false)}
            onConfirm={() => void revoker.revokeOthers()}
          />
        )}
      </AnimatePresence>
    </>
  );
}

/** Device/session management embedded in employee profile. */
export function LoggedDevicesScreen({ embedded = false }: { embedded?: boolean } = {}) {
  const { query, devices, current, others } = useLoggedSessions();
  const revoker = useSessionRevoker();
  const loading = query.isLoading;

  return (
    <div className={embedded ? 'w-full' : 'w-full px-4 py-4 md:px-8'}>
      <PageHeader
        eyebrow="Account · Security"
        title="Logged devices"
        actions={(
          <>
            <RefreshButton label="Refresh logged devices" isFetching={query.isFetching} onRefresh={() => void query.refetch()} />
            <button
              type="button"
              onClick={() => revoker.setConfirmOthers(true)}
              disabled={!others.length || revoker.busy}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={14} /> Sign out others
            </button>
          </>
        )}
      />

      <section className="relative overflow-hidden rounded-[20px] border border-indigo-950/20 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,.32),transparent_46%),radial-gradient(ellipse_at_bottom_left,rgba(139,92,246,.18),transparent_50%),linear-gradient(135deg,#12162e_0%,#161b3d_55%,#0c1024_100%)] p-5 text-white shadow-[0_24px_60px_-34px_rgba(19,23,46,.65)] sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.5)_1px,transparent_1px)] bg-[size:32px_32px] opacity-[0.05] [mask-image:radial-gradient(ellipse_at_center,black,transparent_76%)]" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.08] ring-1 ring-inset ring-white/15">
              <MonitorSmartphone size={22} className="text-indigo-200" />
              <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-[#141935]">
                <Check size={11} strokeWidth={3} />
              </span>
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-indigo-200/60">Current device</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-300/25">
                  <span className="h-1 w-1 rounded-full bg-emerald-300" /> Signed in
                </span>
              </div>
              <h2 className="mt-1.5 truncate font-display text-xl font-extrabold tracking-[-0.03em] text-white sm:text-2xl">
                {current ? deviceLabel(current.userAgent) : loading ? 'Checking this browser…' : 'This browser'}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-white/45">
                <span className="inline-flex items-center gap-1"><Globe2 size={11} /> {current?.ipAddress || 'IP unavailable'}</span>
                <span className="inline-flex items-center gap-1"><CalendarDays size={11} /> Signed in {current ? relativeTime(current.createdAt) : '—'}</span>
                <span className="inline-flex items-center gap-1"><Clock3 size={11} /> Active {current ? relativeTime(current.lastUsedAt) : '—'}</span>
              </p>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2">
            {[
              { label: 'Sessions', value: loading ? '—' : String(devices.length) },
              { label: 'Other devices', value: loading ? '—' : String(others.length) },
              { label: 'Last active', value: current ? relativeTime(current.lastUsedAt) : '—' },
            ].map(item => (
              <div key={item.label} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 py-2 backdrop-blur sm:px-3 sm:py-2.5">
                <span className="block truncate text-[8px] font-bold uppercase tracking-[0.12em] text-white/35 sm:text-[8.5px]">{item.label}</span>
                <strong className="mt-1 block truncate font-display text-[13px] font-extrabold text-white sm:text-[15px]">{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mb-3 mt-6 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-base font-extrabold tracking-[-0.03em] text-slate-950">Other sessions</h2>
          <p className="mt-0.5 text-[10.5px] leading-4 text-slate-400">Devices that can still access your account. Sign out anything you don&apos;t recognise.</p>
        </div>
        <Badge tone={others.length ? 'warning' : 'success'} dot>{others.length ? `${others.length} active` : 'None'}</Badge>
      </div>

      {loading ? (
        <div className="grid gap-2.5">{[1, 2].map(index => <div key={index} className="skeleton h-[82px] rounded-2xl" />)}</div>
      ) : others.length ? (
        <div className="grid gap-2.5">
          {others.map(device => (
            <article
              key={device.id}
              className="group relative overflow-hidden rounded-2xl border border-slate-900/[0.06] bg-white shadow-[0_1px_2px_rgba(19,23,46,.04)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200/80 hover:shadow-[0_16px_30px_-24px_rgba(79,70,229,.45)]"
            >
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-indigo-400 via-violet-400 to-indigo-500" />
              <div className="flex flex-col gap-3 p-4 pl-5 sm:flex-row sm:items-center sm:gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-violet-100/70 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
                  <DeviceGlyph userAgent={device.userAgent} />
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-[13px] font-semibold text-slate-900" title={device.userAgent ?? undefined}>
                    {deviceLabel(device.userAgent)}
                  </strong>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                    <span className="inline-flex items-center gap-1"><Globe2 size={11} className="text-slate-400" /> {device.ipAddress || 'IP unavailable'}</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays size={11} className="text-slate-400" /> Signed in {relativeTime(device.createdAt)}</span>
                    <span className="inline-flex items-center gap-1"><Clock3 size={11} className="text-slate-400" /> Active {relativeTime(device.lastUsedAt)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => revoker.setConfirmDevice(device)}
                  disabled={revoker.busy}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-[10.5px] font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <LogOut size={13} /> Sign out
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-emerald-200 bg-gradient-to-r from-emerald-50/70 to-white p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-inset ring-emerald-100">
            <ShieldCheck size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-slate-800">No other devices</p>
            <p className="mt-0.5 text-[10.5px] text-slate-500">Only this browser is signed in to your account.</p>
          </div>
        </div>
      )}

      <SessionDialogs revoker={revoker} otherCount={others.length} />
    </div>
  );
}

/** Dialog opened from the owner profile page. */
export function LoggedDevicesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && <LoggedDevicesModalBody onClose={onClose} />}
    </AnimatePresence>
  );
}

function LoggedDevicesModalBody({ onClose }: { onClose: () => void }) {
  const { query, devices, current, others } = useLoggedSessions();
  const revoker = useSessionRevoker();
  const loading = query.isLoading;

  return (
    <motion.div
      className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-3 backdrop-blur-sm sm:place-items-center sm:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label="Logged devices"
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[20px] border border-white/70 bg-[#f8fafc] shadow-2xl sm:max-w-xl"
        initial={{ opacity: 0, y: 22, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      >
        <header className="relative overflow-hidden border-b border-slate-900/[0.06] bg-[linear-gradient(135deg,#eef2ff_0%,#ffffff_58%)] px-4 py-4 sm:px-5">
          <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-indigo-200/40 blur-2xl" aria-hidden="true" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-600/25 ring-1 ring-inset ring-white/20">
                <MonitorSmartphone size={20} />
              </span>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-indigo-500/80">Account · Security</p>
                <h2 className="mt-0.5 truncate font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Logged devices</h2>
                <p className="mt-0.5 text-[10.5px] text-slate-500">Sessions that can still access your account</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close logged devices"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-white hover:text-slate-700"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.06] bg-white px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Badge tone="brand" dot>{loading ? '…' : devices.length} active</Badge>
            <span className="text-[10px] text-slate-400">Only sessions that can still be refreshed</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              aria-label="Refresh logged devices"
              className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw size={14} className={query.isFetching ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={() => revoker.setConfirmOthers(true)}
              disabled={!others.length || revoker.busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200/70 bg-rose-50 px-2.5 text-[10.5px] font-semibold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={12} /> Sign out others
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <section>
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">This device</p>
            <CurrentDeviceRow device={current} loading={loading} />
          </section>

          <section className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Other sessions</p>
              <Badge tone={others.length ? 'warning' : 'success'} dot>{loading ? '…' : others.length ? `${others.length} active` : 'None'}</Badge>
            </div>

            {loading ? (
              <div className="grid gap-2">{[1, 2].map(index => <div key={index} className="skeleton h-[68px] rounded-xl" />)}</div>
            ) : others.length ? (
              <div className="grid gap-2">
                {others.map(device => (
                  <article key={device.id} className="flex items-center gap-3 rounded-xl border border-slate-900/[0.07] bg-white p-3 shadow-[0_1px_2px_rgba(19,23,46,.03)] transition hover:border-indigo-200/80">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200/80">
                      <DeviceGlyph userAgent={device.userAgent} size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-[12px] font-semibold text-slate-900" title={device.userAgent ?? undefined}>
                        {deviceLabel(device.userAgent)}
                      </strong>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-1"><Globe2 size={10} className="text-slate-400" /> {device.ipAddress || 'IP unavailable'}</span>
                        <span className="inline-flex items-center gap-1"><Clock3 size={10} className="text-slate-400" /> Active {relativeTime(device.lastUsedAt)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => revoker.setConfirmDevice(device)}
                      disabled={revoker.busy}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[10px] font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <LogOut size={12} /> Sign out
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-emerald-600 ring-1 ring-inset ring-emerald-100">
                  <ShieldCheck size={17} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold text-slate-800">No other devices</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">Only this browser is signed in to your account.</p>
                </div>
              </div>
            )}
          </section>
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-slate-900/[0.06] bg-white px-4 py-3 sm:px-5">
          <p className="hidden text-[10px] text-slate-400 sm:block">Signing out a device ends its session immediately.</p>
          <button type="button" onClick={onClose} className="btn-ghost ml-auto h-9 px-4 text-[11px]">Done</button>
        </footer>
      </motion.section>

      <SessionDialogs revoker={revoker} otherCount={others.length} />
    </motion.div>
  );
}

function RevokeDialog({
  eyebrow,
  title,
  detail,
  confirmLabel,
  busy,
  onCancel,
  onConfirm,
}: {
  eyebrow: string;
  title: string;
  detail: ReactNode;
  confirmLabel: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-[120] grid place-items-end bg-slate-950/50 p-3 backdrop-blur-sm sm:place-items-center sm:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel(); }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        className="w-full rounded-[18px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:p-6"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-1 ring-inset ring-rose-200/60">
              <LogOut size={18} />
            </span>
            <div>
              <p className="eyebrow text-rose-500">{eyebrow}</p>
              <h3 className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">{title}</h3>
            </div>
          </div>
          <button type="button" onClick={onCancel} disabled={busy} aria-label="Close dialog" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">{detail}</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={busy} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <><Loader2 size={15} className="animate-spin" /> Signing out…</> : confirmLabel}
          </button>
        </div>
      </motion.section>
    </motion.div>
  );
}
