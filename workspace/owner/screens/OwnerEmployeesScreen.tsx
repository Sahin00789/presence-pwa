import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CalendarCheck2, Clock3, UserRound, UserRoundCheck, Users } from 'lucide-react';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Badge, Empty, RefreshButton, SectionHeader } from '../../shared/Components';
import type { Dashboard } from '../../../app/types';
import { EmployeeDirectoryCard } from '../components/EmployeeDirectoryCard';
import { MetricStrip, type Metric } from '../components/MetricStrip';
import { useEmployees } from '../hooks/useEmployees';
import { EmployeeLedgerDialog } from '../modals/EmployeeLedgerDialog';
import { EmployeeAttendanceHistoryDialog } from '../modals/EmployeeAttendanceHistoryDialog';
import { PaySalaryDialog, type OwnerLedgerRow } from '../modals/PaySalaryDialog';

export function OwnerEmployeesScreen({
  summary,
  todayAttendance,
  timeZone,
  today,
  onNavigate,
}: {
  summary?: Dashboard['summary'];
  todayAttendance?: Dashboard['attendance'];
  timeZone?: string;
  today?: string;
  onNavigate?: (section: string) => void;
}) {
  const queryClient = useQueryClient();
  const { query: employeesQuery, employees, loading } = useEmployees();
  const [ledgerEmployeeId, setLedgerEmployeeId] = useState<string | null>(null);
  const [attendanceEmployeeId, setAttendanceEmployeeId] = useState<string | null>(null);
  const [paying, setPaying] = useState<{ employeeId: string; name: string; code: string; month: string } | null>(null);
  const ledgerEmployee = ledgerEmployeeId ? employees.find(employee => employee.id === ledgerEmployeeId) ?? null : null;
  const attendanceEmployee = attendanceEmployeeId ? employees.find(employee => employee.id === attendanceEmployeeId) ?? null : null;
  const earningsQuery = useQuery({
    queryKey: queryKeys.ownerEarnings,
    queryFn: () => api<OwnerLedgerRow[]>('/owner/earnings'),
    enabled: Boolean(ledgerEmployeeId || paying),
  });
  const rows = earningsQuery.data ?? [];

  const attendanceByEmployee = useMemo(
    () => new Map((todayAttendance ?? []).map(row => [row.employeeId, row] as const)),
    [todayAttendance],
  );

  const active = employees.filter(employee => employee.status === 'ACTIVE').length;
  const attendanceRate = summary && summary.assigned ? Math.round((summary.present / summary.assigned) * 100) : 0;

  // The directory answers "who is on the team today?" — so its summary is
  // about today's turnout, not roster administration.
  const metrics: Metric[] = !summary ? [] : [
    { label: 'Active team', value: loading ? '—' : active, icon: Users, tone: 'bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-indigo-200/60' },
    { label: 'Assigned today', value: summary.assigned, icon: CalendarCheck2, tone: 'bg-gradient-to-br from-sky-50 to-sky-100/80 text-sky-600 ring-sky-200/60' },
    { label: 'Arrived today', value: summary.present, icon: UserRoundCheck, tone: 'bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-emerald-600 ring-emerald-200/60' },
    { label: 'Not arrived', value: summary.notArrived, icon: Clock3, tone: summary.notArrived > 0 ? 'bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-rose-200/60' : 'bg-gradient-to-br from-slate-50 to-slate-100/80 text-slate-500 ring-slate-200/60' },
  ];

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.045em] text-slate-950 sm:text-3xl">Employees</h1>
        <div className="flex shrink-0 items-center gap-2">
          <RefreshButton label="Refresh employees" isFetching={employeesQuery.isFetching} onRefresh={() => void employeesQuery.refetch()} />
        </div>
      </div>

      {summary && <MetricStrip metrics={metrics} />}

      {summary && summary.assigned > 0 && (
        <section className="surface-solid mb-4 overflow-hidden">
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative grid h-14 w-14 place-items-center">
                <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#eef0fb" strokeWidth="3.5" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="url(#turnout)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={`${(attendanceRate / 100) * 97.4} 97.4`}
                  />
                  <defs>
                    <linearGradient id="turnout" x1="0" y1="0" x2="1" y2="1">
                      <stop stopColor="#5b54f0" />
                      <stop offset="1" stopColor="#4338ca" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="absolute text-[11px] font-bold text-slate-800">{attendanceRate}%</span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-500">Today&apos;s turnout</p>
                <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-slate-900">
                  {summary.present} of {summary.assigned} arrived
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {summary.present === 0
                    ? `No arrivals yet · ${summary.notArrived} still expected.`
                    : summary.late > 0
                      ? `${summary.late} late arrival${summary.late === 1 ? '' : 's'} to review.`
                      : 'Everyone arrived on time so far.'}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => onNavigate?.('Attendance')} className="btn-ghost h-9 px-3 text-[11px]">
                View attendance <ArrowUpRight size={13} />
              </button>
              <button onClick={() => onNavigate?.('Ledger')} className="btn-ghost h-9 px-3 text-[11px]">
                Ledger
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Employee directory"
          description={`${employees.length} ${employees.length === 1 ? 'profile' : 'profiles'} · ${active} active`}
          icon={<Users size={17} />}
          actions={<Badge tone="brand">{employees.length} {employees.length === 1 ? 'person' : 'people'}</Badge>}
        />
        {loading ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map(index => <div key={index} className="skeleton h-[260px] rounded-2xl" />)}
          </div>
        ) : employees.length ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {employees.map(employee => (
              <EmployeeDirectoryCard
                key={employee.id}
                employee={employee}
                todayShift={attendanceByEmployee.get(employee.id) ?? null}
                timeZone={timeZone}
                onOpenLedger={() => setLedgerEmployeeId(employee.id)}
                onOpenAttendance={() => setAttendanceEmployeeId(employee.id)}
              />
            ))}
          </div>
        ) : (
          <div className="p-4">
            <Empty
              icon={<UserRound size={21} />}
              title="No employees yet"
              detail="Create employee profiles from Workforce."
            />
          </div>
        )}
      </section>

      {ledgerEmployee && (
        <EmployeeLedgerDialog
          employee={ledgerEmployee}
          today={today}
          onClose={() => setLedgerEmployeeId(null)}
          onPay={(employee, selectedMonth) => setPaying({ employeeId: employee.id, name: employee.fullName, code: employee.employeeCode, month: selectedMonth })}
        />
      )}
      {attendanceEmployee && (
        <EmployeeAttendanceHistoryDialog
          employee={attendanceEmployee}
          today={today}
          onClose={() => setAttendanceEmployeeId(null)}
        />
      )}
      {paying && (
        <PaySalaryDialog
          employeeId={paying.employeeId}
          employeeName={paying.name}
          employeeCode={paying.code}
          month={paying.month}
          monthLabel={new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${paying.month}-01T12:00:00Z`))}
          today={today ?? new Date().toISOString().slice(0, 10)}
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
    </div>
  );
}
