import { useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CalendarDays, CheckCircle2, Clock3, Loader2, X, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { Badge } from '../../shared/Components';
import { money } from '../../shared/format';

type AttendanceJob = {
  assignmentId: string;
  employeeName: string;
  employeeCode: string;
  shiftName: string;
  workDate: string;
  status: 'PRESENT' | 'HALF_SHIFT' | 'ABSENT';
  amountInr: number;
};

type LeaveJob = {
  leaveRequestId: string;
  assignmentId: string;
  employeeName: string;
  employeeCode: string;
  shiftName: string;
  workDate: string;
  amountInr: number;
};

type DayRecordJob = {
  date: string;
  dayType: 'HOLIDAY' | 'OFF_DAY';
  employeeName: string;
  employeeCode: string;
  reason: string;
  amountInr: number;
};

type PendingDepartureJob = {
  assignmentId: string;
  employeeName: string;
  employeeCode: string;
  shiftName: string;
  workDate: string;
  clockInAt: string | null;
};

type PendingPayroll = {
  date: string;
  attendance: AttendanceJob[];
  leave: LeaveJob[];
  dayRecords: DayRecordJob[];
  pendingDepartures: PendingDepartureJob[];
  notDue: number;
};

type FinalizerResult = {
  attendanceProcessed: number;
  leaveSettled: number;
  dayRecordsProcessed: number;
  leaveSettlementError: boolean;
  dayRecordErrors: number;
  pendingDeparture: number;
  skipped: number;
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(`${value}T12:00:00`));
}

function timeLabel(value: string | null) {
  if (!value) return 'Unknown time';
  return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })
    .format(new Date(value));
}

function Section({
  title,
  icon,
  count,
  children,
}: {
  title: string;
  icon: ReactNode;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/50">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-700">{icon}{title}</div>
        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500 ring-1 ring-slate-200">{count}</span>
      </div>
      <div className="divide-y divide-slate-200/60">{children}</div>
    </section>
  );
}

function EmployeeLine({ name, code, detail }: { name: string; code: string; detail: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <strong className="truncate text-[12px] font-semibold text-slate-900">{name}</strong>
        <span className="shrink-0 font-mono text-[9px] text-slate-400">{code}</span>
      </div>
      <p className="mt-0.5 truncate text-[10px] text-slate-500">{detail}</p>
    </div>
  );
}

export function PayrollSyncModal({
  onClose,
  onSynced,
}: {
  onClose: () => void;
  onSynced: () => Promise<void> | void;
}) {
  const [syncing, setSyncing] = useState(false);
  const pendingQuery = useQuery({
    queryKey: ['owner', 'payroll', 'pending'],
    queryFn: () => api<PendingPayroll>('/owner/payroll/pending'),
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const pending = pendingQuery.data;
  const attendance = pending?.attendance ?? [];
  const leave = pending?.leave ?? [];
  const dayRecords = pending?.dayRecords ?? [];
  const pendingDepartures = pending?.pendingDepartures ?? [];
  const notDue = pending?.notDue ?? 0;
  const jobCount = attendance.length + leave.length + dayRecords.length;
  const totalAmount = [...attendance, ...leave, ...dayRecords].reduce((sum, job) => sum + job.amountInr, 0);

  useEffect(() => {
    if (pendingQuery.error) {
      toast.error(pendingQuery.error instanceof Error ? pendingQuery.error.message : 'Could not load pending payroll jobs.');
    }
  }, [pendingQuery.error]);

  async function sync() {
    if (syncing || jobCount === 0) return;
    setSyncing(true);
    try {
      const result = await api<FinalizerResult>('/owner/payroll/finalize', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const posted = result.attendanceProcessed + result.leaveSettled + result.dayRecordsProcessed;
      const pendingNote = result.pendingDeparture > 0 ? ` · ${result.pendingDeparture} awaiting clock-out` : '';
      if (result.leaveSettlementError || result.dayRecordErrors > 0) {
        toast.error('Payroll sync finished with some errors. Check the server logs.');
      } else if (posted === 0) {
        toast.success('Everything was already up to date.');
      } else {
        toast.success(`Synced ${posted} entr${posted === 1 ? 'y' : 'ies'}${pendingNote}.`);
      }
      await pendingQuery.refetch();
      await onSynced();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sync payroll.');
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={event => { if (event.target === event.currentTarget && !syncing) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payroll-sync-title"
        className="animate-rise flex max-h-[92vh] w-full flex-col rounded-t-[24px] border border-white/70 bg-white shadow-2xl sm:max-h-[85vh] sm:max-w-2xl sm:rounded-[16px]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200/70 p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
              <Zap size={18} />
            </span>
            <div>
              <p className="eyebrow text-indigo-600">Payroll · Catch-up</p>
              <h3 id="payroll-sync-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Sync payroll</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Review the actual jobs the scheduler will post{pending ? ` as of ${dateLabel(pending.date)}` : ''}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={syncing}
            aria-label="Close payroll sync"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          ><X size={18} /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {pendingQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(index => <div key={index} className="skeleton h-24 rounded-xl" />)}
            </div>
          ) : pendingQuery.isError ? (
            <div className="rounded-xl border border-rose-200/70 bg-rose-50/60 p-4 text-[12px] text-rose-700">
              <p className="font-semibold">Could not load pending jobs.</p>
              <button type="button" onClick={() => void pendingQuery.refetch()} className="btn-ghost mt-2 h-8 px-3 text-[10px]">Try again</button>
            </div>
          ) : jobCount === 0 && pendingDepartures.length === 0 && notDue === 0 ? (
            <div className="grid place-items-center rounded-xl border border-emerald-200/70 bg-emerald-50/60 px-5 py-10 text-center">
              <CheckCircle2 size={26} className="text-emerald-600" />
              <p className="mt-2 text-[13px] font-semibold text-emerald-800">Everything is up to date</p>
              <p className="mt-1 max-w-sm text-[11px] text-emerald-700/80">There are no attendance, leave, holiday, or off-day jobs waiting to be posted.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                  {jobCount} job{jobCount === 1 ? '' : 's'}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/60">
                  {money(totalAmount)} total
                </span>
                {pendingDepartures.length > 0 && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200/60">
                    {pendingDepartures.length} awaiting clock-out
                  </span>
                )}
              </div>
              {attendance.length > 0 && (
                <Section title="Attendance to finalize" icon={<Clock3 size={13} />} count={attendance.length}>
                  {attendance.map(job => {
                    const tone = job.status === 'ABSENT' ? 'danger' : job.status === 'HALF_SHIFT' ? 'warning' : 'success';
                    const label = job.status === 'HALF_SHIFT' ? 'Half shift' : job.status === 'ABSENT' ? 'Absent' : 'Present';
                    return (
                      <div key={job.assignmentId} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <EmployeeLine
                          name={job.employeeName}
                          code={job.employeeCode}
                          detail={`${dateLabel(job.workDate)} · ${job.shiftName}`}
                        />
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge tone={tone}>{label}</Badge>
                          <strong className="w-20 text-right text-[12px] font-bold tabular-nums text-slate-900">{money(job.amountInr)}</strong>
                        </div>
                      </div>
                    );
                  })}
                </Section>
              )}

              {leave.length > 0 && (
                <Section title="Leave to settle" icon={<CalendarDays size={13} />} count={leave.length}>
                  {leave.map(job => (
                    <div key={job.leaveRequestId} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <EmployeeLine
                        name={job.employeeName}
                        code={job.employeeCode}
                        detail={`${dateLabel(job.workDate)} · ${job.shiftName}`}
                      />
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge tone="info">Leave</Badge>
                        <strong className="w-20 text-right text-[12px] font-bold tabular-nums text-slate-900">{money(job.amountInr)}</strong>
                      </div>
                    </div>
                  ))}
                </Section>
              )}

              {dayRecords.length > 0 && (
                <Section title="Holiday / off-day pay" icon={<CalendarDays size={13} />} count={dayRecords.length}>
                  {dayRecords.map((job, index) => {
                    const label = job.dayType === 'HOLIDAY'
                      ? 'Holiday'
                      : job.reason === 'PREMISES_OFFDAY'
                        ? 'Premises off-day'
                        : 'Employee off-day';
                    return (
                      <div key={`${job.date}-${job.employeeCode}-${index}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <EmployeeLine
                          name={job.employeeName}
                          code={job.employeeCode}
                          detail={`${dateLabel(job.date)} · ${label}`}
                        />
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge tone={job.dayType === 'HOLIDAY' ? 'brand' : 'neutral'}>{job.dayType === 'HOLIDAY' ? 'Holiday' : 'Off-day'}</Badge>
                          <strong className="w-20 text-right text-[12px] font-bold tabular-nums text-slate-900">{money(job.amountInr)}</strong>
                        </div>
                      </div>
                    );
                  })}
                </Section>
              )}

              {pendingDepartures.length > 0 && (
                <Section title="Awaiting clock-out" icon={<AlertTriangle size={13} />} count={pendingDepartures.length}>
                  {pendingDepartures.map(job => (
                    <div key={job.assignmentId} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <EmployeeLine
                        name={job.employeeName}
                        code={job.employeeCode}
                        detail={`${dateLabel(job.workDate)} · ${job.shiftName} · in at ${timeLabel(job.clockInAt)}`}
                      />
                      <Badge tone="warning">Needs review</Badge>
                    </div>
                  ))}
                  <p className="px-3.5 py-2.5 text-[10px] leading-4 text-amber-700">
                    These shifts have a clock-in but no departure. They are not auto-posted until the clock-out is resolved.
                  </p>
                </Section>
              )}

              {notDue > 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-50/60 p-3 text-[10.5px] leading-4 text-amber-700">
                  <Clock3 size={14} className="mt-0.5 shrink-0" />
                  {notDue} shift{notDue === 1 ? '' : 's'} still inside the 12-hour absence window. They will appear on a later sync.
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-slate-400">Idempotent — re-running never double-posts.</p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={syncing} className="btn-ghost h-11 px-5 text-sm">Close</button>
            <button
              type="button"
              onClick={() => void sync()}
              disabled={syncing || jobCount === 0}
              className="btn-primary h-11 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              {syncing
                ? <><Loader2 size={15} className="animate-spin" /> Syncing…</>
                : <><Zap size={15} /> Sync {jobCount} job{jobCount === 1 ? '' : 's'}</>}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
