import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Banknote, History, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Badge, MonthSelector } from '../../shared/Components';
import { money } from '../../shared/format';
import type { OwnerLedgerRow } from './PaySalaryDialog';
import type { EmployeeFormRecord } from './EmployeeFormDialog';

export type EmployeeMonthStats = {
  month: string;
  shifts: { present: number; halfShift: number; absent: number; leave: number };
  offDays: { employee: number; premises: number };
  holidays: number;
  overtime: number;
};

export function EmployeeLedgerDialog({
  employee,
  today,
  initialMonth,
  onClose,
  onPay,
}: {
  employee: EmployeeFormRecord;
  today?: string;
  initialMonth?: string;
  onClose: () => void;
  onPay?: (employee: EmployeeFormRecord, month: string) => void;
}) {
  const ledgerQuery = useQuery({
    queryKey: queryKeys.ownerEmployeeEarnings(employee.id),
    queryFn: () => api<OwnerLedgerRow[]>(`/owner/employees/${employee.id}/earnings`),
  });
  const rows = ledgerQuery.data ?? [];
  const loading = ledgerQuery.isLoading;
  const currentMonth = (today ?? new Date().toISOString().slice(0, 10)).slice(0, 7);
  const [month, setMonth] = useState(initialMonth ?? currentMonth);
  const [entryFilter, setEntryFilter] = useState<'all' | 'earnings' | 'payments'>('all');
  const statsQuery = useQuery({
    queryKey: queryKeys.ownerEmployeeMonthStats(employee.id, month),
    queryFn: () => api<EmployeeMonthStats>(`/owner/employees/${employee.id}/month-stats?month=${encodeURIComponent(month)}`),
  });
  const stats = statsQuery.data;
  const statValue = (value: number | undefined) => statsQuery.isSuccess ? String(value ?? 0) : '-';

  useEffect(() => {
    if (ledgerQuery.error) {
      toast.error(ledgerQuery.error instanceof Error ? ledgerQuery.error.message : 'Could not load employee ledger.');
    }
  }, [ledgerQuery.error]);

  useEffect(() => {
    if (statsQuery.error) {
      toast.error(statsQuery.error instanceof Error ? statsQuery.error.message : 'Could not load shift stats.');
    }
  }, [statsQuery.error]);

  const startMonth = useMemo(() => {
    const candidates = [initialMonth?.slice(0, 7), employee.joiningDate?.slice(0, 7), ...rows.map(row => row.earningDate.slice(0, 7))]
      .filter((value): value is string => Boolean(value))
      .sort();
    return candidates[0] ?? currentMonth;
  }, [employee.joiningDate, initialMonth, rows, currentMonth]);

  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${month}-01T12:00:00Z`));
  const monthRows = useMemo(() => rows.filter(row => row.earningDate.startsWith(month)), [rows, month]);
  const visibleRows = useMemo(() => monthRows.filter(row =>
    entryFilter === 'all' || (entryFilter === 'payments') === (row.sourceType === 'PAYMENT'),
  ), [monthRows, entryFilter]);
  const earnedInr = monthRows.filter(row => row.sourceType !== 'PAYMENT').reduce((sum, row) => sum + row.amountInr, 0);
  const paidInr = monthRows.filter(row => row.sourceType === 'PAYMENT').reduce((sum, row) => sum - row.amountInr, 0);
  const dueInr = earnedInr - paidInr;
  const lifetimeEarnedInr = rows.filter(row => row.sourceType !== 'PAYMENT').reduce((sum, row) => sum + row.amountInr, 0);
  const lifetimePaidInr = rows.filter(row => row.sourceType === 'PAYMENT').reduce((sum, row) => sum - row.amountInr, 0);
  const lifetimeDueInr = lifetimeEarnedInr - lifetimePaidInr;
  const dateLabel = (value: string) =>
    new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`));

  return (
    <div className="fixed inset-0 z-[75] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-ledger-title"
        className="animate-rise max-h-[90dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-3.5 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-2xl sm:rounded-[18px] sm:p-4"
      >
        <header className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar name={employee.fullName} imageUrl={employee.avatarUrl} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 id="employee-ledger-title" className="truncate font-display text-base font-extrabold tracking-tight text-slate-950 sm:text-lg">{employee.fullName}</h2>
                <Badge tone={employee.status === 'ACTIVE' ? 'success' : 'neutral'} dot>{employee.status === 'ACTIVE' ? 'Active' : 'Inactive'}</Badge>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-slate-500">
                <span className="font-mono text-[9.5px]">{employee.employeeCode}</span>
                {employee.designation ? ` · ${employee.designation}` : ''} · {employee.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onPay && (
              <button
                type="button"
                onClick={() => onPay(employee, month)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-[10px] font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                title={`Record salary payment for ${employee.fullName}`}
              >
                <Banknote size={13} /> Pay salary
              </button>
            )}
            <button onClick={onClose} aria-label="Close ledger" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={16} /></button>
          </div>
        </header>

        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="grid divide-y divide-slate-200/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">Selected month</span>
                <span className="text-[9px] font-medium text-slate-500">{monthLabel}</span>
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                <LedgerMetric label="Earned" value={loading ? '—' : money(earnedInr)} />
                <LedgerMetric label="Paid" value={loading ? '—' : money(paidInr)} />
                <LedgerMetric label="Due" value={loading ? '—' : money(dueInr)} tone={dueInr < 0 ? 'text-rose-600' : 'text-emerald-700'} />
              </div>
            </div>
            <div className="px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">Lifetime</span>
                <span className="text-[9px] font-medium text-slate-500">All entries</span>
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                <LedgerMetric label="Earned" value={loading ? '—' : money(lifetimeEarnedInr)} />
                <LedgerMetric label="Paid" value={loading ? '—' : money(lifetimePaidInr)} />
                <LedgerMetric label="Due" value={loading ? '—' : money(lifetimeDueInr)} tone={lifetimeDueInr < 0 ? 'text-rose-600' : 'text-emerald-700'} />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-600"><History size={12} /> Ledger</span>
            <span className="text-[9px] font-medium text-slate-400">Select month</span>
          </div>
          <MonthSelector
            value={month}
            max={currentMonth}
            start={startMonth}
            onChange={setMonth}
            label="Select employee ledger month"
            variant="inline"
          />
        </div>

        <section className="mt-2 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 bg-slate-50/60 px-3 py-1.5">
            <span className="text-[9.5px] font-semibold text-slate-700">Activities · {monthLabel}</span>
            <span className="text-[8.5px] text-slate-400">Selected month</span>
          </div>
          <div className="grid grid-cols-4 gap-1 p-2">
            <ShiftStat label="Present" value={statValue(stats?.shifts.present)} tone="text-emerald-700" />
            <ShiftStat label="Half shift" value={statValue(stats?.shifts.halfShift)} tone="text-amber-700" />
            <ShiftStat label="Absent" value={statValue(stats?.shifts.absent)} tone="text-rose-600" />
            <ShiftStat label="Leave" value={statValue(stats?.shifts.leave)} tone="text-sky-700" />
            <ShiftStat label="My off day" value={statValue(stats?.offDays.employee)} />
            <ShiftStat label="Premises off" value={statValue(stats?.offDays.premises)} />
            <ShiftStat label="Holiday" value={statValue(stats?.holidays)} tone="text-violet-700" />
            <ShiftStat label="Overtime" value={statValue(stats?.overtime)} tone="text-indigo-700" />
          </div>
        </section>

        <section className="mt-2 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 bg-slate-50/60 px-3 py-2">
            <span className="text-[10px] font-semibold text-slate-700">Transactions · {monthLabel}</span>
            <Badge tone="neutral">{loading ? 'Loading' : `${visibleRows.length} ${visibleRows.length === 1 ? 'entry' : 'entries'}`}</Badge>
          </div>
          <div className="flex items-center gap-1.5 border-b border-slate-200/60 px-3 py-2" role="group" aria-label="Filter ledger entries">
            {(['all', 'earnings', 'payments'] as const).map(option => (
              <button
                key={option}
                type="button"
                aria-pressed={entryFilter === option}
                onClick={() => setEntryFilter(option)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold capitalize transition ${
                  entryFilter === option
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="space-y-1.5 p-3">
              {[1, 2, 3].map(index => <div key={index} className="skeleton h-8 rounded-lg" />)}
            </div>
          ) : visibleRows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/60 text-[8.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    <th className="w-28 px-3 py-1.5">Date</th>
                    <th className="w-24 px-2.5 py-1.5">Entry</th>
                    <th className="px-2.5 py-1.5">Description</th>
                    <th className="w-24 px-3 py-1.5 text-right">Amount</th>
                    <th className="w-28 px-3 py-1.5 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map(row => {
                    const payment = row.sourceType === 'PAYMENT';
                    return (
                      <tr key={row.id} className="transition hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-3 py-2 text-[10.5px] tabular-nums text-slate-500">{dateLabel(row.earningDate)}</td>
                        <td className="px-2.5 py-2">
                          <Badge tone={payment ? 'info' : row.entryType === 'CREDIT' ? 'success' : row.entryType === 'REVERSAL' ? 'danger' : 'neutral'}>
                            {payment ? 'PAYMENT' : row.entryType.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="px-2.5 py-2 text-[10.5px] leading-4 text-slate-600">{row.description ?? <span className="text-slate-300">No description</span>}</td>
                        <td className={`whitespace-nowrap px-3 py-2 text-right text-[11px] font-bold tabular-nums ${row.amountInr < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                          {money(row.amountInr)}
                        </td>
                        <td className={`whitespace-nowrap px-3 py-2 text-right text-[10.5px] font-semibold tabular-nums ${(row.runningBalanceInr ?? 0) < 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                          {row.runningBalanceInr === undefined ? '—' : money(row.runningBalanceInr)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 px-3 py-6 text-center">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-400"><History size={14} /></span>
              <span>
                <strong className="block text-[10.5px] font-semibold text-slate-700">
                  {monthRows.length === 0 ? `No ledger entries in ${monthLabel}` : `No ${entryFilter === 'payments' ? 'payments' : 'earnings'} in ${monthLabel}`}
                </strong>
                <span className="text-[9.5px] text-slate-400">
                  {monthRows.length === 0 ? 'Try another month or sync payroll.' : `No ${entryFilter === 'payments' ? 'payment' : 'earning'} entries were posted in ${monthLabel}.`}
                </span>
              </span>
            </div>
          )}
        </section>

        <p className="mt-1.5 text-center text-[8.5px] leading-3.5 text-slate-400">Summarized from the latest ledger entries available to the owner workspace.</p>
      </section>
    </div>
  );
}

function LedgerMetric({ label, value, tone = 'text-slate-900' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <span className="block text-[8.5px] font-medium text-slate-400">{label}</span>
      <strong className={`mt-0.5 block truncate text-[12.5px] font-bold tabular-nums ${tone}`}>{value}</strong>
    </div>
  );
}

function ShiftStat({ label, value, tone = 'text-slate-900' }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-50 px-1.5 py-1.5 text-center ring-1 ring-inset ring-slate-200/60">
      <strong className={`block text-[12px] font-bold leading-none tabular-nums ${tone}`}>{value}</strong>
      <span className="mt-1 block truncate text-[7.5px] font-medium leading-tight text-slate-500">{label}</span>
    </div>
  );
}

