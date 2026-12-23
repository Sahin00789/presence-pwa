import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck2, CalendarClock, CalendarOff, Loader2, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Badge, Empty, RefreshButton, SectionHeader } from '../../shared/Components';
import { SecondaryScreenHeaderActions, useSecondaryScreenHeader } from '../../shared/layouts/SecondaryScreenHeaderContext';
import { formatLeaveDate, leaveStatusDot, leaveStatusLabel, leaveStatusTone } from '../../shared/leave';
import type { LeaveRequest, LeaveStatus } from '../../../app/types';
import { RequestLeaveModal } from '../modals/RequestLeaveModal';

type StatusFilter = 'ALL' | LeaveStatus;

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function EmployeeLeavePanel({ organisationId, timeZone }: { organisationId: string; timeZone: string }) {
  const secondaryHeader = useSecondaryScreenHeader();
  const leaveQuery = useQuery({
    queryKey: queryKeys.employeeLeave,
    queryFn: () => api<LeaveRequest[]>(`/employee/leave?organisationId=${encodeURIComponent(organisationId)}`),
  });
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [requesting, setRequesting] = useState(false);
  const [cancelling, setCancelling] = useState<LeaveRequest | null>(null);

  const rows = leaveQuery.data ?? [];

  useEffect(() => {
    if (leaveQuery.error) {
      toast.error(leaveQuery.error instanceof Error ? leaveQuery.error.message : 'Could not load your leave requests.');
    }
  }, [leaveQuery.error]);

  const pending = rows.filter(row => row.status === 'PENDING');
  const approved = rows.filter(row => row.status === 'APPROVED');
  const rejected = rows.filter(row => row.status === 'REJECTED');
  const visible = useMemo(() => (filter === 'ALL' ? rows : rows.filter(row => row.status === filter)), [rows, filter]);
  const today = new Date().toISOString().slice(0, 10);
  const nextApproved = approved
    .filter(row => row.workDate >= today)
    .sort((a, b) => a.workDate.localeCompare(b.workDate))[0] ?? null;

  const fmtDateTime = (value: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value));

  return (
    <div className="grid w-full items-start gap-4">
      <section className="relative overflow-hidden rounded-[16px] bg-[radial-gradient(ellipse_at_top_right,rgba(45,212,191,.18),transparent_42%),linear-gradient(145deg,#12413f,#092a2c)] p-5 text-white shadow-float">
        <div className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl" />
        <span className="pointer-events-none absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-teal-200 ring-1 ring-inset ring-white/10 sm:right-5 sm:top-5"><CalendarOff size={19} /></span>

        <div className="relative grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-6">
          <div className="min-w-0 pr-14">
            <p className="eyebrow text-white/40">Leave requests</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <strong className="font-display text-[34px] font-extrabold leading-none tracking-[-0.04em]">{pending.length}</strong>
              <span className="text-[10px] text-white/40">awaiting owner review</span>
            </div>
            <p className="mt-3 max-w-md text-[10px] leading-4 text-white/40">
              {nextApproved ? `Next approved leave: ${formatLeaveDate(nextApproved.workDate)}.` : 'Choose from your upcoming shifts to request time off.'}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="grid grid-cols-2 gap-2 sm:flex-1 lg:flex-none">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-white/40">Approved</span>
                <strong className="mt-1 block font-display text-lg font-extrabold leading-none">{approved.length}</strong>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-white/40">Rejected</span>
                <strong className="mt-1 block font-display text-lg font-extrabold leading-none">{rejected.length}</strong>
              </div>
            </div>
            <button onClick={() => setRequesting(true)} className="flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 text-[11px] font-semibold text-teal-50 ring-1 ring-inset ring-white/15 transition hover:bg-white/15 sm:w-auto sm:px-5">
              <Plus size={14} /> Request leave
            </button>
          </div>
        </div>
      </section>

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="My leave"
          description="Track requests and their review status"
          icon={<CalendarClock size={17} />}
          actions={
            <>
              {secondaryHeader
                ? <SecondaryScreenHeaderActions><RefreshButton label="Refresh leave" isFetching={leaveQuery.isFetching} onRefresh={() => void leaveQuery.refetch()} /></SecondaryScreenHeaderActions>
                : <RefreshButton label="Refresh leave" isFetching={leaveQuery.isFetching} onRefresh={() => void leaveQuery.refetch()} />}
              <Badge tone="brand">{rows.length} total</Badge>
            </>
          }
        />
        <div className="flex flex-wrap gap-1.5 border-b border-slate-900/[0.05] px-4 py-2.5">
          {FILTERS.map(option => {
            const selected = filter === option.value;
            const count = option.value === 'ALL' ? rows.length : rows.filter(row => row.status === option.value).length;
            return (
              <button
                key={option.value}
                onClick={() => setFilter(option.value)}
                aria-pressed={selected}
                className={`rounded-full px-3 py-1 text-[10px] font-semibold transition ${selected ? 'bg-teal-700 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200/80 hover:text-slate-700'}`}
              >
                {option.label} ({count})
              </button>
            );
          })}
        </div>

        {leaveQuery.isLoading ? (
          <div className="space-y-2.5 p-4">{[1, 2, 3].map(index => <div key={index} className="skeleton h-16 rounded-xl" />)}</div>
        ) : visible.length ? (
          <div className="divide-y divide-slate-900/[0.05]">
            {visible.map(row => (
              <article key={row.id} className="grid gap-2 px-4 py-3.5 transition hover:bg-slate-50/60 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] font-semibold text-slate-900">{formatLeaveDate(row.workDate)}</span>
                    <Badge tone={leaveStatusTone(row.status)} dot={leaveStatusDot(row.status)}>{leaveStatusLabel[row.status]}</Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-slate-400">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600"><CalendarCheck2 size={11} className="text-teal-600" /> {row.shiftName}</span>
                    <span className="text-slate-300">·</span>
                    <span className="tabular-nums">{row.shiftHours}</span>
                    <span className="text-slate-300">·</span>
                    <span>{row.premisesName}</span>
                  </div>
                  <p className="mt-1 truncate text-[10.5px] text-slate-500">{row.reason}</p>
                  {row.reviewRemarks && <p className="mt-0.5 truncate text-[10.5px] text-slate-400">Owner note: {row.reviewRemarks}</p>}
                  {row.reviewedByName && row.reviewedAt && <p className="mt-0.5 text-[10px] text-slate-400">Reviewed by {row.reviewedByName} · {fmtDateTime(row.reviewedAt)}</p>}
                </div>
                <div className="flex items-center gap-1.5 sm:justify-end">
                  {row.status === 'PENDING' ? (
                    <button onClick={() => setCancelling(row)} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[10px] font-semibold text-rose-600 transition hover:bg-rose-50">
                      <X size={12} /> Withdraw
                    </button>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-400">{leaveStatusLabel[row.status]}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid min-h-[170px] p-4 lg:min-h-[320px]">
            <Empty
              icon={<CalendarOff size={21} />}
              title={filter === 'ALL' ? 'No leave requests yet' : `No ${FILTERS.find(option => option.value === filter)?.label.toLowerCase()} requests`}
              detail={filter === 'ALL' ? 'Request leave for an upcoming shift and it will appear here.' : 'Try a different status filter.'}
              action={<button onClick={() => setRequesting(true)} className="btn-primary h-9 px-3 text-[11px]"><Plus size={13} /> Request leave</button>}
            />
          </div>
        )}
      </section>

      {requesting && (
        <RequestLeaveModal
          organisationId={organisationId}
          timeZone={timeZone}
          onClose={() => setRequesting(false)}
          onSaved={async () => { await leaveQuery.refetch(); }}
        />
      )}
      {cancelling && (
        <WithdrawLeaveDialog
          leave={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={async () => { await leaveQuery.refetch(); }}
        />
      )}
    </div>
  );
}

function WithdrawLeaveDialog({ leave, onClose, onCancelled }: { leave: LeaveRequest; onClose: () => void; onCancelled?: () => Promise<void> | void }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    try {
      await api(`/employee/leave/${leave.id}`, { method: 'DELETE' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeLeave }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerLeave }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
      ]);
      toast.success('Leave request withdrawn.');
      await onCancelled?.();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not withdraw the leave request.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="withdraw-leave-title" className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-1 ring-inset ring-rose-200/60"><CalendarOff size={18} /></span>
            <div>
              <p className="eyebrow text-rose-500">Leave · Withdraw</p>
              <h3 id="withdraw-leave-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Withdraw request</h3>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close withdraw dialog" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Withdraw your leave request for <strong className="font-semibold text-slate-700">{formatLeaveDate(leave.workDate)} · {leave.shiftName}</strong>. You can request leave again later if the shift is still available.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Keep request</button>
          <button type="button" onClick={() => void submit()} disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Withdrawing…</> : 'Withdraw request'}
          </button>
        </div>
      </section>
    </div>
  );
}
