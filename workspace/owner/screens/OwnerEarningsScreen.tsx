import { useEffect, useMemo, useState } from 'react';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins, History, Search, TrendingUp, Wallet, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Badge, Empty, MonthSelector, PageHeader, RefreshButton, SectionHeader, StatCard } from '../../shared/Components';
import { money } from '../../shared/format';
import { useEmployees } from '../hooks/useEmployees';
import { EmployeeLedgerDialog, type EmployeeMonthStats } from '../modals/EmployeeLedgerDialog';
import { PaySalaryDialog, type OwnerLedgerRow } from '../modals/PaySalaryDialog';
import type { EmployeeFormRecord } from '../modals/EmployeeFormDialog';
import { PayrollSyncModal } from '../modals/PayrollSyncModal';

type EmployeeLedger = {
  id: string;
  name: string;
  code: string;
  avatarUrl: string | null;
  balanceInr: number;
  earnedInr: number;
  paidInr: number;
  dueInr: number;
  rows: OwnerLedgerRow[];
  employee: EmployeeFormRecord | null;
};

export function OwnerEarningsScreen({ today, registrationDate }: { today: string; registrationDate?: string }) {
  const queryClient = useQueryClient();
  const { query: employeesQuery, employees } = useEmployees();
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const earningsQuery = useQuery({
    queryKey: queryKeys.ownerEarnings,
    queryFn: () => api<OwnerLedgerRow[]>('/owner/earnings'),
  });
  const rows = earningsQuery.data ?? [];
  const loading = earningsQuery.isLoading || employeesQuery.isLoading;
  const [query, setQuery] = useState('');
  const [syncOpen, setSyncOpen] = useState(false);
  const [ledgerEmployee, setLedgerEmployee] = useState<EmployeeFormRecord | null>(null);
  const [paying, setPaying] = useState<{ employeeId: string; name: string; code: string; month: string } | null>(null);

  useEffect(() => {
    if (earningsQuery.error) {
      toast.error(earningsQuery.error instanceof Error ? earningsQuery.error.message : 'Could not load the ledger.');
    }
  }, [earningsQuery.error]);

  async function refreshAfterSync() {
    await earningsQuery.refetch();
    void queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard });
    void queryClient.invalidateQueries({ queryKey: queryKeys.employees });
    void queryClient.invalidateQueries({ queryKey: ['owner', 'attendance'] });
  }

  const startMonth = useMemo(() => {
    const candidates = [registrationDate?.slice(0, 7), ...rows.map(row => row.earningDate.slice(0, 7))]
      .filter((value): value is string => Boolean(value))
      .sort();
    return candidates[0] ?? currentMonth;
  }, [registrationDate, rows, currentMonth]);

  const monthRows = useMemo(() => rows.filter(row => row.earningDate.startsWith(month)), [rows, month]);
  const total = monthRows.reduce((sum, row) => sum + row.amountInr, 0);
  const credited = monthRows.filter(row => row.amountInr > 0).reduce((sum, row) => sum + row.amountInr, 0);
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${month}-01T12:00:00Z`));

  const balances = useMemo(() => {
    const result: Record<string, number> = {};
    for (const row of rows) result[row.employeeId] = (result[row.employeeId] ?? 0) + row.amountInr;
    return result;
  }, [rows]);

  const employeeLedgers = useMemo(() => {
    const groups = new Map<string, EmployeeLedger>();
    for (const employee of employees) {
      if (employee.status !== 'ACTIVE') continue;
      groups.set(employee.id, {
        id: employee.id,
        name: employee.fullName,
        code: employee.employeeCode,
        avatarUrl: employee.avatarUrl ?? null,
        balanceInr: balances[employee.id] ?? 0,
        earnedInr: 0,
        paidInr: 0,
        dueInr: 0,
        rows: [],
        employee,
      });
    }
    for (const row of monthRows) {
      let group = groups.get(row.employeeId);
      if (!group) {
        group = {
          id: row.employeeId,
          name: row.employeeName,
          code: row.employeeCode,
          avatarUrl: row.avatarUrl,
          balanceInr: balances[row.employeeId] ?? 0,
          earnedInr: 0,
          paidInr: 0,
          dueInr: 0,
          rows: [],
          employee: employees.find(employee => employee.id === row.employeeId) ?? null,
        };
        groups.set(row.employeeId, group);
      }
      group.rows.push(row);
      if (row.sourceType === 'PAYMENT') group.paidInr += -row.amountInr;
      else group.earnedInr += row.amountInr;
    }
    for (const group of groups.values()) group.dueInr = group.earnedInr - group.paidInr;
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code));
  }, [employees, monthRows, balances]);

  const monthStatsQueries = useQueries({
    queries: employeeLedgers.map(group => ({
      queryKey: queryKeys.ownerEmployeeMonthStats(group.id, month),
      queryFn: () => api<EmployeeMonthStats>(`/owner/employees/${group.id}/month-stats?month=${encodeURIComponent(month)}`),
      enabled: !employeesQuery.isLoading && !earningsQuery.isLoading,
    })),
  });
  const monthStatsByEmployee = new Map(
    employeeLedgers.map((group, index) => [group.id, monthStatsQueries[index]] as const),
  );

  const visibleLedgers = useMemo(() => {
    const term = query.trim().toLowerCase();
    const result: Array<{ group: EmployeeLedger; rows: OwnerLedgerRow[] }> = [];
    for (const group of employeeLedgers) {
      const filteredRows = group.rows;
      const employeeMatches = `${group.name} ${group.code}`.toLowerCase().includes(term);
      const matchedRows = employeeMatches
        ? filteredRows
        : filteredRows.filter(row => `${row.description ?? ''} ${row.entryType} ${row.sourceType}`.toLowerCase().includes(term));
      if (!term || employeeMatches || matchedRows.length) result.push({ group, rows: matchedRows });
    }
    return result;
  }, [employeeLedgers, query]);
  const visibleEntryCount = visibleLedgers.reduce((sum, { rows: visibleRows }) => sum + visibleRows.length, 0);
  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow="Payroll · Ledger"
        title="Ledger"
        description="Employee earnings and payments recorded in the append-only ledger."
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSyncOpen(true)}
              className="btn-primary h-9 px-3.5 text-[11px]"
              title="Review and post due attendance, leave, holiday, and off-day earnings"
            >
              <Zap size={14} /> Sync payroll
            </button>
            <RefreshButton
              label="Refresh ledger"
              isFetching={earningsQuery.isFetching || employeesQuery.isFetching}
              onRefresh={() => { void earningsQuery.refetch(); void employeesQuery.refetch(); }}
            />
          </div>
        }
      />

      <div className="mb-4">
        <MonthSelector value={month} max={currentMonth} start={startMonth} onChange={setMonth} label="Select ledger month" />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard label="Month total" value={money(total)} hint={`Posted in ${monthLabel}`} icon={<Wallet size={16} />} tone="brand" />
        <StatCard label="Credited" value={money(credited)} hint={`Positive entries in ${monthLabel}`} icon={<TrendingUp size={16} />} tone="success" />
        <StatCard label="Entries" value={monthRows.length} hint="Auditable source records" icon={<Coins size={16} />} tone="info" />
        <StatCard
          label="Average entry"
          value={monthRows.length ? money(Math.round(total / monthRows.length)) : money(0)}
          hint={`Across entries in ${monthLabel}`}
          icon={<Coins size={16} />}
          tone="warning"
        />
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Ledger"
          description={`${visibleEntryCount} ${visibleEntryCount === 1 ? 'entry' : 'entries'} across ${visibleLedgers.length} ${visibleLedgers.length === 1 ? 'employee' : 'employees'} in ${monthLabel}`}
          icon={<Coins size={17} />}
          actions={
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search employee or entry"
                aria-label="Search ledger"
                className="field-shell h-9 w-40 rounded-xl pl-8 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-400 sm:w-64"
              />
            </div>
          }
        />

        {loading ? (
          <div className="space-y-3 p-4 md:p-5">
            {[1, 2, 3].map(index => <div key={index} className="skeleton h-44 rounded-2xl" />)}
          </div>
        ) : visibleLedgers.length ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 md:p-5 xl:grid-cols-3">
            {visibleLedgers.map(({ group, rows: groupRows }) => {
              const statsQuery = monthStatsByEmployee.get(group.id);
              const stats = statsQuery?.data;
              const activityStats = [
                { label: 'Present', value: stats?.shifts.present },
                { label: 'Half shift', value: stats?.shifts.halfShift },
                { label: 'Absent', value: stats?.shifts.absent },
                { label: 'Leave', value: stats?.shifts.leave },
                { label: 'Employee off', value: stats?.offDays.employee },
                { label: 'Premises off', value: stats?.offDays.premises },
                { label: 'Holiday', value: stats?.holidays },
                { label: 'Overtime', value: stats?.overtime },
              ];
              return (
                <article key={group.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(19,23,46,.04)] transition hover:border-indigo-200 hover:shadow-[0_12px_28px_-18px_rgba(79,70,229,.35)]">
                <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
                  <Avatar name={group.name} imageUrl={group.avatarUrl} size="md" />
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-[14px] font-bold tracking-[-0.02em] text-slate-950">{group.name}</strong>
                    <p className="mt-1 truncate font-mono text-[10px] text-slate-500">{group.code}</p>
                  </div>
                  <Badge tone={groupRows.length ? 'brand' : 'neutral'}>
                    {groupRows.length} {groupRows.length === 1 ? 'entry' : 'entries'}
                  </Badge>
                </div>
                <div className="flex-1 px-4 py-3">
                  <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">{monthLabel} summary</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-slate-50 px-2.5 py-2">
                      <span className="block text-[9px] font-medium text-slate-500">Earned</span>
                      <strong className="mt-1 block truncate text-[12px] font-bold tabular-nums text-slate-900">{money(group.earnedInr)}</strong>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-2.5 py-2">
                      <span className="block text-[9px] font-medium text-slate-500">Paid</span>
                      <strong className="mt-1 block truncate text-[12px] font-bold tabular-nums text-slate-900">{money(group.paidInr)}</strong>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 px-2.5 py-2">
                      <span className="block text-[9px] font-medium text-emerald-700">Due</span>
                      <strong className={`mt-1 block truncate text-[12px] font-bold tabular-nums ${group.dueInr < 0 ? 'text-rose-600' : 'text-emerald-800'}`}>
                        {money(group.dueInr)}
                      </strong>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2">
                    <span className="text-[10px] text-slate-500">Lifetime ledger balance</span>
                    <strong className="text-[12px] font-bold tabular-nums text-slate-800">{money(group.balanceInr)}</strong>
                  </div>
                  {!groupRows.length && (
                    <p className="mt-2 text-[10px] text-slate-400">No entries posted this month.</p>
                  )}
                  {groupRows.length > 0 && (
                    <div className="mt-2.5 max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100">
                      {groupRows.map(row => {
                        const payment = row.sourceType === 'PAYMENT';
                        return (
                          <div key={row.id} className="flex items-center justify-between gap-2 px-3 py-2">
                            <div className="min-w-0">
                              <strong className="block truncate text-[10px] font-semibold text-slate-800">
                                {row.description ?? (payment ? 'Salary payment' : row.entryType.replace(/_/g, ' '))}
                              </strong>
                              <span className="mt-0.5 block text-[9px] text-slate-400">
                                {new Date(`${row.earningDate}T12:00:00Z`).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  timeZone: 'UTC',
                                })} · {payment ? 'Payment' : row.entryType.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <strong className={`shrink-0 text-[10px] font-bold tabular-nums ${row.amountInr < 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                              {money(row.amountInr)}
                            </strong>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Monthly activity</p>
                      <span className="text-[9px] text-slate-400">{monthLabel}</span>
                    </div>
                    {statsQuery?.isError ? (
                      <button
                        type="button"
                        onClick={() => void statsQuery.refetch()}
                        className="text-left text-[10px] font-medium text-rose-600 hover:text-rose-700"
                      >
                        Could not load activity counts · Retry
                      </button>
                    ) : (
                      <div className="grid grid-cols-4 gap-1.5">
                        {activityStats.map(stat => (
                          <div key={stat.label} className="rounded-lg bg-slate-50 px-2 py-1.5">
                            <span className="block truncate text-[8px] font-medium text-slate-500">{stat.label}</span>
                            <strong className="mt-0.5 block text-[11px] font-bold tabular-nums text-slate-800">
                              {statsQuery?.isLoading || stat.value === undefined ? '—' : stat.value}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="border-t border-slate-100 bg-slate-50/50 p-3">
                  <button
                    type="button"
                    onClick={() => { if (group.employee) setLedgerEmployee(group.employee); }}
                    disabled={!group.employee}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                    title={`View ${group.name}'s ledger`}
                  >
                    <History size={14} /> View ledger
                  </button>
                </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-4">
            <Empty
              icon={<Coins size={21} />}
              title={query ? 'No matching employees or entries' : 'No employees to show'}
              detail={query
                ? 'Try a different employee name, code, or entry type.'
                : 'Add active employees to see their ledger cards here.'}
            />
          </div>
        )}
      </section>

      <p className="mt-4 flex items-center justify-center gap-2 text-[10px] text-slate-400">
        <span className="h-1 w-1 rounded-full bg-emerald-500" /> Ledger entries are append-only and corrected with reversals.
      </p>
      {ledgerEmployee && (
        <EmployeeLedgerDialog
          employee={ledgerEmployee}
          today={today}
          initialMonth={month}
          onClose={() => setLedgerEmployee(null)}
          onPay={(employee, selectedMonth) => setPaying({ employeeId: employee.id, name: employee.fullName, code: employee.employeeCode, month: selectedMonth })}
        />
      )}
      {paying && (
        <PaySalaryDialog
          employeeId={paying.employeeId}
          employeeName={paying.name}
          employeeCode={paying.code}
          month={paying.month}
          monthLabel={new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${paying.month}-01T12:00:00Z`))}
          today={today}
          rows={rows}
          onClose={() => setPaying(null)}
          onSaved={async () => {
            await earningsQuery.refetch();
            void queryClient.invalidateQueries({ queryKey: queryKeys.ownerEmployeeEarnings(paying.employeeId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard });
            void queryClient.invalidateQueries({ queryKey: queryKeys.employees });
          }}
        />
      )}
      {syncOpen && <PayrollSyncModal onClose={() => setSyncOpen(false)} onSynced={refreshAfterSync} />}
    </div>
  );
}
