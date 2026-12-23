import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Coins, Mail, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Badge, Empty, PageHeader, RefreshButton, SectionHeader } from '../../shared/Components';
import { money } from '../../shared/format';
import { EmployeeShiftAssignModal } from '../modals/EmployeeShiftAssignModal';

type Schedule = { id: string; premisesShiftId: string; dayName: string; shiftName: string; startTime: string; endTime: string };
const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

type Employee = { id: string; fullName: string; employeeCode: string; status: string; avatarUrl?: string | null; designation?: string | null; email?: string; holidayPay?: number; offDayPay?: number };

export function ShiftAssignmentsScreen() {
  const employeesQuery = useQuery({
    queryKey: queryKeys.employees,
    queryFn: () => api<Employee[]>('/employees'),
  });
  const employees = (employeesQuery.data ?? []).filter(employee => employee.status === 'ACTIVE');
  const loading = employeesQuery.isLoading;
  const [assigning, setAssigning] = useState<Employee | null>(null);

  useEffect(() => {
    if (employeesQuery.data) setAssigning(previous => previous ? employees.find(employee => employee.id === previous.id) ?? previous : null);
  }, [employeesQuery.data]);
  useEffect(() => {
    if (employeesQuery.error) {
      toast.error(employeesQuery.error instanceof Error ? employeesQuery.error.message : 'Could not load employees.');
    }
  }, [employeesQuery.error]);

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow="Scheduling · Assignments"
        title="Shift assignments"
        description="Set a weekly shift template for an employee. Dated assignments repeat automatically."
        headerActions={
          <RefreshButton label="Refresh employees" isFetching={employeesQuery.isFetching} onRefresh={() => void employeesQuery.refetch()} />
        }
      />

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Employees"
          description={`${employees.length} active employee${employees.length === 1 ? '' : 's'}`}
          icon={<UserRound size={17} />}
          actions={<Badge tone="brand">{employees.length} active</Badge>}
        />
        {loading ? (
          <div className="scrollbar-slim max-h-[65dvh] overflow-y-auto sm:max-h-[calc(100dvh-16rem)]">
            <div className="grid gap-2.5 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">{[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-[150px] rounded-xl" />)}</div>
          </div>
        ) : employees.length ? (
          <div className="scrollbar-slim max-h-[65dvh] overflow-y-auto overscroll-contain sm:max-h-[calc(100dvh-16rem)]">
            <div className="grid gap-2.5 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
              {employees.map(employee => (
                <article
                  key={employee.id}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-900/[0.06] bg-white shadow-[0_1px_2px_rgba(19,23,46,.04)] transition duration-200 hover:border-indigo-200/70 hover:shadow-[0_14px_28px_-22px_rgba(79,70,229,.45)]"
                >
                  <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400" />
                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="relative shrink-0 rounded-full ring-2 ring-white shadow-sm">
                          <Avatar name={employee.fullName} imageUrl={employee.avatarUrl} size="md" />
                          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <strong className="block truncate text-[13.5px] font-semibold tracking-[-0.01em] text-slate-950">{employee.fullName}</strong>
                          <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500">{employee.designation || 'No designation'}</p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                        <span className="h-1 w-1 rounded-full bg-emerald-500" aria-hidden="true" /> Active
                      </span>
                    </div>

                    <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="inline-flex shrink-0 items-center rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wide text-slate-600">{employee.employeeCode}</span>
                      <span className="flex min-w-0 items-center gap-1 text-[10px] text-slate-500">
                        <Mail size={11} className="shrink-0 text-slate-400" />
                        <span className="truncate" title={employee.email}>{employee.email || 'No email'}</span>
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400"><Coins size={10} className="text-amber-500" /> Unwork</span>
                      <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">Holiday {money(employee.holidayPay ?? 0)}</span>
                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">Off day {money(employee.offDayPay ?? 0)}</span>
                    </div>

                    <AssignedShiftsPreview employeeId={employee.id} />

                    <div className="mt-3 flex flex-1 items-end border-t border-slate-900/[0.06] pt-2.5">
                      <button onClick={() => setAssigning(employee)} className="btn-primary h-9 w-full px-3 text-[10.5px]">
                        <CalendarDays size={13} /> Assign shifts
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-4">
            <Empty icon={<UserRound size={21} />} title="No active employees" detail="Add active employees before assigning shifts." />
          </div>
        )}
      </section>

      {assigning && (
        <EmployeeShiftAssignModal
          employee={assigning}
          onClose={() => setAssigning(null)}
          onSaved={() => void employeesQuery.refetch()}
        />
      )}
    </div>
  );
}

function AssignedShiftsPreview({ employeeId }: { employeeId: string }) {
  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.employeeShiftSchedules(employeeId),
    queryFn: () => api<Schedule[]>(`/employees/${employeeId}/shift-schedules`),
  });

  const byDay = DAY_ORDER.map(day => ({
    day,
    shifts: data.filter(s => s.dayName === day),
  })).filter(g => g.shifts.length > 0);

  return (
    <div className="mt-2 rounded-lg border border-slate-900/[0.05] bg-slate-50/60">
      <div className="flex items-center justify-between gap-2 border-b border-slate-900/[0.05] px-2.5 py-1.5">
        <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">Weekly shifts</p>
        <span className="text-[9px] font-semibold text-slate-400">{data.length ? `${data.length} assigned` : 'None'}</span>
      </div>
      <div className="scrollbar-slim max-h-24 overflow-y-auto px-2 py-1.5">
        {isLoading ? (
          <p className="py-1 text-[10px] text-slate-400">Loading shifts…</p>
        ) : byDay.length ? (
          <div className="space-y-1">
            {byDay.map(group => (
              <div key={group.day} className="flex items-start gap-1.5">
                <span className="mt-0.5 w-8 shrink-0 text-[9px] font-semibold text-slate-500">{group.day.slice(0, 3)}</span>
                <div className="flex min-w-0 flex-1 flex-wrap gap-1">
                  {group.shifts.map(shift => (
                    <span key={shift.id} className="inline-flex max-w-full items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[9px] text-slate-600 ring-1 ring-inset ring-slate-900/[0.05]">
                      <span className="truncate font-medium text-slate-700">{shift.shiftName}</span>
                      <span className="shrink-0 tabular-nums text-slate-400">{shift.startTime.slice(0, 5)}–{shift.endTime.slice(0, 5)}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-1 text-[10px] text-slate-400">No shifts assigned yet.</p>
        )}
      </div>
    </div>
  );
}
