import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Play,
  Plus,
  Search,
  Timer,
  UserRound,
  Wallet,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Badge, Empty, PageHeader, RefreshButton, SectionHeader, StatCard } from '../../shared/Components';
import { money } from '../../shared/format';
import { formatMinutes, overtimeMinutes, overtimeStatusLabel, overtimeStatusTone } from '../../shared/overtime';
import type { OvertimeAssignment, OvertimeStatus } from '../../../app/types';
import type { EmployeeFormRecord } from '../modals/EmployeeFormDialog';
import { BookOvertimeModal } from '../modals/BookOvertimeModal';
import { CancelOvertimeDialog } from '../modals/CancelOvertimeDialog';

type View = 'roster' | 'logs';
type StatusFilter = 'ALL' | OvertimeStatus;

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'IN_PROGRESS', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function OwnerOvertimeScreen({ timeZone }: { timeZone: string }) {
  const queryClient = useQueryClient();
  const overtimeQuery = useQuery({
    queryKey: queryKeys.overtime,
    queryFn: () => api<OvertimeAssignment[]>('/overtime'),
  });
  const employeesQuery = useQuery({
    queryKey: queryKeys.employees,
    queryFn: () => api<EmployeeFormRecord[]>('/employees'),
  });

  const rows = overtimeQuery.data ?? [];
  const employees = useMemo(
    () => (employeesQuery.data ?? []).filter(employee => employee.status === 'ACTIVE'),
    [employeesQuery.data],
  );
  const loading = overtimeQuery.isLoading || employeesQuery.isLoading;
  const [view, setView] = useState<View>('roster');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [bookingFor, setBookingFor] = useState<EmployeeFormRecord | null>(null);
  const [cancelling, setCancelling] = useState<OvertimeAssignment | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (overtimeQuery.error) {
      toast.error(overtimeQuery.error instanceof Error ? overtimeQuery.error.message : 'Could not load overtime.');
    }
  }, [overtimeQuery.error]);
  useEffect(() => {
    if (employeesQuery.error) {
      toast.error(employeesQuery.error instanceof Error ? employeesQuery.error.message : 'Could not load employees.');
    }
  }, [employeesQuery.error]);

  const employeeMap = useMemo(() => new Map(employees.map(employee => [employee.id, employee])), [employees]);
  const term = search.trim().toLowerCase();

  const scheduledCount = rows.filter(row => row.status === 'SCHEDULED').length;
  const activeCount = rows.filter(row => row.status === 'IN_PROGRESS').length;
  const completedRows = rows.filter(row => row.status === 'COMPLETED');
  const completedPay = completedRows.reduce((sum, row) => sum + row.overtimePay, 0);

  const filteredEmployees = useMemo(() => {
    if (!term) return employees;
    return employees.filter(employee => `${employee.fullName} ${employee.employeeCode} ${employee.email} ${employee.designation ?? ''}`.toLowerCase().includes(term));
  }, [employees, term]);

  const filteredLogs = useMemo(() => {
    return rows.filter(row => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (!term) return true;
      const employee = employeeMap.get(row.employeeId);
      return `${employee?.fullName ?? ''} ${employee?.employeeCode ?? ''} ${row.notes ?? ''} ${row.cancellationReason ?? ''}`.toLowerCase().includes(term);
    });
  }, [rows, statusFilter, term, employeeMap]);

  const fmtDate = (value: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  const fmtTime = (value: string) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value));

  async function act(row: OvertimeAssignment, action: 'start' | 'complete') {
    setBusyId(row.id);
    try {
      await api(`/overtime/${row.id}/${action}`, { method: 'POST' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.overtime }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeOvertime }),
      ]);
      toast.success(action === 'start' ? 'Overtime started.' : 'Overtime completed and pay posted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not ${action} overtime.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow="Scheduling · Overtime"
        title="Overtime"
        description="Book overtime for your team, monitor active sessions, and review completed payouts."
        headerActions={
          <RefreshButton
            label="Refresh overtime"
            isFetching={overtimeQuery.isFetching || employeesQuery.isFetching}
            onRefresh={() => { void overtimeQuery.refetch(); void employeesQuery.refetch(); }}
          />
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard label="Scheduled" value={scheduledCount} hint="Awaiting start" icon={<CalendarDays size={16} />} tone="info" />
        <StatCard label="Active now" value={activeCount} hint="In-progress sessions" icon={<Timer size={16} />} tone="warning" />
        <StatCard label="Completed" value={completedRows.length} hint="Finalized overtime" icon={<CheckCircle2 size={16} />} tone="success" />
        <StatCard label="Overtime pay" value={money(completedPay)} hint="Posted to ledger" icon={<Wallet size={16} />} tone="brand" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex rounded-xl border border-slate-900/[0.07] bg-white p-1 shadow-[0_1px_2px_rgba(19,23,46,.04)]">
          {([
            { value: 'roster', label: `Roster (${employees.length})`, icon: UserRound },
            { value: 'logs', label: `Logs (${rows.length})`, icon: Timer },
          ] as const).map(({ value, label, icon: Icon }) => {
            const selected = view === value;
            return (
              <button
                key={value}
                onClick={() => setView(value)}
                aria-pressed={selected}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[11px] font-semibold transition-all ${
                  selected ? 'bg-gradient-to-b from-[#6f67ff] to-[#5047e0] text-white shadow-[0_6px_14px_-8px_rgba(79,70,229,.65)]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            );
          })}
        </div>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search employee or note"
            aria-label="Search overtime"
            className="field-shell h-10 w-full rounded-xl pl-8 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-400 sm:w-64"
          />
        </div>
      </div>

      {view === 'roster' ? (
        <section className="surface-solid overflow-hidden">
          <SectionHeader
            title="Team roster"
            description="Book overtime directly for an active employee"
            icon={<UserRound size={17} />}
            actions={<Badge tone="brand">{filteredEmployees.length} employees</Badge>}
          />
          {loading ? (
            <div className="grid gap-2.5 p-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map(index => <div key={index} className="skeleton h-[92px] rounded-xl" />)}
            </div>
          ) : filteredEmployees.length ? (
            <div className="grid gap-2.5 p-4 sm:grid-cols-2 xl:grid-cols-2">
              {filteredEmployees.map(employee => {
                const memberRows = rows.filter(row => row.employeeId === employee.id);
                const memberActive = memberRows.filter(row => row.status === 'IN_PROGRESS').length;
                const memberScheduled = memberRows.filter(row => row.status === 'SCHEDULED').length;
                const memberCompleted = memberRows.filter(row => row.status === 'COMPLETED');
                const memberMinutes = memberRows.filter(row => row.status !== 'CANCELLED').reduce((sum, row) => sum + overtimeMinutes(row), 0);
                const memberEarned = memberCompleted.reduce((sum, row) => sum + row.overtimePay, 0);
                return (
                  <article key={employee.id} className="flex flex-col overflow-hidden rounded-[12px] border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/40 shadow-[0_1px_2px_rgba(19,23,46,.04)] transition duration-200 hover:border-indigo-200/80 hover:shadow-[0_14px_28px_-24px_rgba(79,70,229,.4)]">
                    <div className="flex items-center gap-3 p-3">
                      <Avatar name={employee.fullName} imageUrl={employee.avatarUrl} size="md" />
                      <div className="min-w-0 flex-1">
                        <strong className="block truncate text-[12.5px] font-semibold text-slate-900">{employee.fullName}</strong>
                        <span className="mt-0.5 block truncate text-[10.5px] text-slate-400">
                          <span className="font-mono text-[9.5px] text-slate-500">{employee.employeeCode}</span>
                          {employee.designation ? ` · ${employee.designation}` : ''}
                        </span>
                      </div>
                      <button onClick={() => setBookingFor(employee)} className="btn-primary h-9 shrink-0 px-3 text-[11px]">
                        <Plus size={13} /> Book OT
                      </button>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-slate-900/[0.05] bg-slate-50/50 px-3 py-2">
                      {memberActive > 0 && <Badge tone="warning" dot>{memberActive} active</Badge>}
                      {memberScheduled > 0 && <Badge tone="info">{memberScheduled} scheduled</Badge>}
                      {memberActive === 0 && memberScheduled === 0 && (
                        <Badge tone="neutral">{memberCompleted.length > 0 ? `${memberCompleted.length} completed` : 'No active OT'}</Badge>
                      )}
                      <span className="ml-auto text-[10px] font-medium tabular-nums text-slate-500">
                        {formatMinutes(memberMinutes)} OT
                        {memberEarned > 0 && <span className="font-semibold text-emerald-600"> · {money(memberEarned)}</span>}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="p-4">
              <Empty
                icon={<UserRound size={21} />}
                title={term ? 'No matching employees' : 'No active employees'}
                detail={term ? 'Try a different employee name, code, or designation.' : 'Add active employees before booking overtime.'}
              />
            </div>
          )}
        </section>
      ) : (
        <section className="surface-solid overflow-hidden">
          <SectionHeader
            title="Overtime log"
            description="Scheduled, active, completed, and cancelled overtime"
            icon={<Timer size={17} />}
            actions={<Badge tone="brand">{filteredLogs.length} entries</Badge>}
          />
          <div className="flex flex-wrap gap-1.5 border-b border-slate-900/[0.05] px-4 py-2.5">
            {STATUS_FILTERS.map(filter => {
              const selected = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  onClick={() => setStatusFilter(filter.value)}
                  aria-pressed={selected}
                  className={`rounded-full px-3 py-1 text-[10px] font-semibold transition ${selected ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200/80 hover:text-slate-700'}`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
          {loading ? (
            <div className="space-y-2.5 p-4">
              {[1, 2, 3, 4].map(index => <div key={index} className="skeleton h-16 rounded-xl" />)}
            </div>
          ) : filteredLogs.length ? (
            <div className="divide-y divide-slate-900/[0.05]">
              {filteredLogs.map(row => {
                const employee = employeeMap.get(row.employeeId);
                return (
                  <article key={row.id} className="grid gap-3 px-4 py-3.5 transition hover:bg-slate-50/60 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto] sm:items-center sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={employee?.fullName ?? 'Employee'} imageUrl={employee?.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="truncate text-[12.5px] font-semibold text-slate-900">{employee?.fullName ?? 'Unknown employee'}</strong>
                          <Badge tone={overtimeStatusTone(row.status)}>{overtimeStatusLabel[row.status]}</Badge>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-slate-400">
                          <span className="font-mono text-[9.5px] text-slate-500">{employee?.employeeCode ?? '—'}</span> · {fmtDate(row.workDate)}
                        </div>
                      </div>
                    </div>
                    <div className="min-w-0 text-[10.5px] text-slate-500">
                      <div className="flex items-center gap-1.5 font-medium tabular-nums text-slate-700">
                        <Clock3 size={12} className="shrink-0 text-indigo-500" /> {fmtTime(row.scheduledStart)} – {fmtTime(row.scheduledEnd)}
                      </div>
                      <div className="mt-0.5">
                        {formatMinutes(overtimeMinutes(row))} · <strong className="font-semibold text-slate-700">{money(row.overtimePay)}</strong>
                        {row.actualStart && <span className="text-slate-400"> · actual {fmtTime(row.actualStart)}{row.actualEnd ? ` – ${fmtTime(row.actualEnd)}` : ''}</span>}
                      </div>
                      {row.notes && <div className="mt-0.5 truncate text-slate-400">{row.notes}</div>}
                      {row.status === 'CANCELLED' && row.cancellationReason && <div className="mt-0.5 truncate text-rose-400">Cancelled: {row.cancellationReason}</div>}
                    </div>
                    <div className="flex items-center gap-1.5 sm:justify-end">
                      {row.status === 'SCHEDULED' && (
                        <>
                          <button onClick={() => void act(row, 'start')} disabled={busyId === row.id} className="btn-ghost h-8 px-2.5 text-[10px] disabled:opacity-40">
                            <Play size={12} /> Start
                          </button>
                          <button onClick={() => setCancelling(row)} disabled={busyId === row.id} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[10px] font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-40">
                            <XCircle size={12} /> Cancel
                          </button>
                        </>
                      )}
                      {row.status === 'IN_PROGRESS' && (
                        <button onClick={() => void act(row, 'complete')} disabled={busyId === row.id} className="btn-primary h-8 px-2.5 text-[10px] disabled:opacity-40">
                          <CheckCircle2 size={12} /> Complete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="p-4">
              <Empty
                icon={<Timer size={21} />}
                title={term || statusFilter !== 'ALL' ? 'No matching overtime' : 'No overtime yet'}
                detail={term || statusFilter !== 'ALL' ? 'Try a different filter or search term.' : 'Book overtime from the roster to get started.'}
              />
            </div>
          )}
        </section>
      )}

      {bookingFor && (
        <BookOvertimeModal
          employees={employees}
          employee={bookingFor}
          timeZone={timeZone}
          onClose={() => setBookingFor(null)}
          onSaved={async () => { await overtimeQuery.refetch(); }}
        />
      )}
      {cancelling && (
        <CancelOvertimeDialog
          overtime={cancelling}
          employeeName={employeeMap.get(cancelling.employeeId)?.fullName ?? 'this employee'}
          onClose={() => setCancelling(null)}
          onCancelled={async () => { await overtimeQuery.refetch(); }}
        />
      )}
    </div>
  );
}
