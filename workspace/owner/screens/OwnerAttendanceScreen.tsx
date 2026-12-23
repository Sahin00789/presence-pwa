import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Play, Timer, UserRoundCheck, Users, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import type { Dashboard, OvertimeAssignment } from '../../../app/types';
import { Avatar, Badge, Empty, PageHeader, RefreshButton, SectionHeader, StatCard } from '../../shared/Components';
import { formatMinutes, overtimeMinutes, overtimeStatusLabel, overtimeStatusTone } from '../../shared/overtime';
import { CancelOvertimeDialog } from '../modals/CancelOvertimeDialog';
import { ManualAttendanceDialog } from '../modals/ManualAttendanceDialog';
import { ManualOvertimeCompletionDialog } from '../modals/ManualOvertimeCompletionDialog';
import type { EmployeeFormRecord } from '../modals/EmployeeFormDialog';

type AttendanceRow = Dashboard['attendance'][number];
type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';
type EmployeeGroup = {
  employeeId: string;
  employeeName: string;
  avatarUrl: string | null;
  designation: string | null;
  shifts: AttendanceRow[];
  overtime: OvertimeAssignment[];
};

function shiftStatus(row: AttendanceRow): { label: string; tone: Tone } {
  if (row.clockOutAt) return { label: 'Departed', tone: 'success' };
  if (row.clockInAt) {
    const late = Number(row.lateMinutes ?? 0);
    return late > 0 ? { label: `Late ${late}m`, tone: 'warning' } : { label: 'Arrived', tone: 'success' };
  }
  switch (row.attendanceStatus) {
    case 'LEAVE':
      return { label: 'On leave', tone: 'info' };
    case 'HOLIDAY':
      return { label: 'Holiday', tone: 'neutral' };
    case 'OFF_DAY':
      return { label: 'Off day', tone: 'neutral' };
    case 'ABSENT':
      return { label: 'Absent', tone: 'danger' };
    default:
      return { label: 'Not arrived', tone: 'neutral' };
  }
}

function dayStatus(group: EmployeeGroup): { label: string; tone: Tone } {
  const { shifts, overtime } = group;
  if (!shifts.length) {
    if (overtime.some(entry => entry.status === 'IN_PROGRESS')) return { label: 'Overtime active', tone: 'warning' };
    if (overtime.length && overtime.every(entry => entry.status === 'COMPLETED' || entry.status === 'CANCELLED')) return { label: 'Completed', tone: 'success' };
    return { label: 'Overtime scheduled', tone: 'info' };
  }
  const arrived = shifts.filter(row => row.clockInAt).length;
  const allShiftsDeparted = shifts.every(row => row.clockOutAt !== null);
  const overtimeInProgress = overtime.some(entry => entry.status === 'IN_PROGRESS');
  const overtimeScheduled = overtime.some(entry => entry.status === 'SCHEDULED');
  const overtimePending = overtime.some(entry => entry.status === 'SCHEDULED' || entry.status === 'IN_PROGRESS');
  const late = shifts.some(row => Number(row.lateMinutes ?? 0) > 0);
  if (allShiftsDeparted && overtimeInProgress) return { label: 'Overtime active', tone: 'warning' };
  if (allShiftsDeparted && overtimeScheduled) return { label: 'Overtime scheduled', tone: 'info' };
  if (allShiftsDeparted && !overtimePending) return { label: 'Completed', tone: 'success' };
  if (arrived === shifts.length) return late ? { label: 'Late', tone: 'warning' } : { label: 'On duty', tone: 'success' };
  if (arrived > 0) return { label: `${arrived}/${shifts.length} arrived`, tone: 'info' };
  if (overtimeInProgress) return { label: 'Overtime active', tone: 'warning' };
  return { label: 'Not arrived', tone: 'neutral' };
}

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const fromKey = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};

export function OwnerAttendanceScreen({ data }: { data: Dashboard }) {
  const queryClient = useQueryClient();
  const today = data.date;
  const minMonth = data.organisation.registrationDate.slice(0, 7);
  const minDate = data.organisation.registrationDate;
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(today);
  const [manualShift, setManualShift] = useState<AttendanceRow | null>(null);
  const [manualOvertime, setManualOvertime] = useState<OvertimeAssignment | null>(null);
  const [cancellingOvertime, setCancellingOvertime] = useState<OvertimeAssignment | null>(null);
  const [busyOvertimeId, setBusyOvertimeId] = useState<string | null>(null);
  const attendanceQuery = useQuery({
    queryKey: queryKeys.ownerAttendance(selectedDate),
    queryFn: async () => (await api<{ date: string; attendance: AttendanceRow[] }>(`/owner/attendance?date=${selectedDate}`)).attendance,
    initialData: selectedDate === today ? data.attendance : undefined,
  });
  const rows = attendanceQuery.data ?? [];
  const loading = attendanceQuery.isFetching;
  const overtimeQuery = useQuery({
    queryKey: [...queryKeys.overtime, selectedDate],
    queryFn: () => api<OvertimeAssignment[]>(`/overtime?from=${selectedDate}&to=${selectedDate}`),
  });
  const employeesQuery = useQuery({
    queryKey: queryKeys.employees,
    queryFn: () => api<EmployeeFormRecord[]>('/employees'),
  });
  const overtimeRows = overtimeQuery.data ?? [];
  const employeeMap = useMemo(
    () => new Map((employeesQuery.data ?? []).map(employee => [employee.id, employee])),
    [employeesQuery.data],
  );
  const groups = useMemo(() => {
    const map = new Map<string, EmployeeGroup>();
    rows.forEach(row => {
      const group = map.get(row.employeeId);
      if (group) {
        group.shifts.push(row);
        return;
      }
      map.set(row.employeeId, {
        employeeId: row.employeeId,
        employeeName: row.employeeName,
        avatarUrl: row.avatarUrl,
        designation: row.designation,
        shifts: [row],
        overtime: [],
      });
    });
    overtimeRows.forEach(entry => {
      const group = map.get(entry.employeeId);
      if (group) {
        group.overtime.push(entry);
        return;
      }
      const employee = employeeMap.get(entry.employeeId);
      if (employee) {
        map.set(entry.employeeId, {
          employeeId: employee.id,
          employeeName: employee.fullName,
          avatarUrl: employee.avatarUrl ?? null,
          designation: employee.designation,
          shifts: [],
          overtime: [entry],
        });
      }
    });
    return Array.from(map.values());
  }, [rows, overtimeRows, employeeMap]);

  const monthDate = fromKey(`${selectedMonth}-01`);
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(monthDate);
  const dates = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const maxDay = selectedMonth === today.slice(0, 7) ? Number(today.slice(8, 10)) : daysInMonth;
    const minDay = selectedMonth === minMonth ? Number(minDate.slice(8, 10)) : 1;
    const count = Math.max(0, maxDay - minDay + 1);
    return Array.from({ length: count }, (_, index) => dateKey(new Date(year, month - 1, maxDay - index, 12)));
  }, [selectedMonth, today, minMonth, minDate]);

  useEffect(() => {
    if (attendanceQuery.error) {
      toast.error(attendanceQuery.error instanceof Error ? attendanceQuery.error.message : 'Could not load attendance.');
    }
  }, [attendanceQuery.error]);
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

  function changeMonth(next: string) {
    if (next > today.slice(0, 7) || next < minMonth) return;
    setSelectedMonth(next);
    const daysInMonth = new Date(Number(next.slice(0, 4)), Number(next.slice(5, 7)), 0).getDate();
    const maxDay = next === today.slice(0, 7) ? Number(today.slice(8, 10)) : daysInMonth;
    const minDay = next === minMonth ? Number(minDate.slice(8, 10)) : 1;
    const day = Math.min(maxDay, Math.max(minDay, maxDay));
    setSelectedDate(`${next}-${String(day).padStart(2, '0')}`);
  }

  const arrived = groups.filter(group => group.shifts.some(row => row.clockInAt !== null) || group.overtime.some(entry => entry.actualStart !== null)).length;
  const late = groups.filter(group => group.shifts.some(row => Number(row.lateMinutes ?? 0) > 0)).length;
  const departed = groups.filter(group => group.shifts.length
    ? group.shifts.every(row => row.clockOutAt !== null) && group.overtime.every(entry => entry.status === 'COMPLETED' || entry.status === 'CANCELLED')
    : group.overtime.length > 0 && group.overtime.every(entry => entry.status === 'COMPLETED')).length;
  const stats = [
    { label: 'Assigned', value: groups.length, icon: <Users size={16} />, tone: 'brand' as const, hint: 'Employees scheduled for this date' },
    { label: 'Arrived', value: arrived, icon: <UserRoundCheck size={16} />, tone: 'success' as const, hint: `${groups.length ? Math.round((arrived / groups.length) * 100) : 0}% turnout` },
    { label: 'Late', value: late, icon: <Clock3 size={16} />, tone: 'warning' as const, hint: 'Arrivals after scheduled start' },
    { label: 'Not arrived', value: groups.length - arrived, icon: <CalendarDays size={16} />, tone: 'neutral' as const, hint: `${departed} completed so far` },
  ];

  const fmtTime = (value: string) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: data.premises.timezone }).format(new Date(value));
  const todaySelected = selectedDate === today;

  async function refreshAttendance() {
    await Promise.all([
      attendanceQuery.refetch(),
      overtimeQuery.refetch(),
      queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
    ]);
  }

  async function startOvertime(entry: OvertimeAssignment) {
    setBusyOvertimeId(entry.id);
    try {
      await api(`/overtime/${entry.id}/start`, { method: 'POST' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.overtime }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerAttendance(selectedDate) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeOvertime }),
      ]);
      await overtimeQuery.refetch();
      toast.success('Overtime started.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not start overtime.');
    } finally {
      setBusyOvertimeId(null);
    }
  }

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow="Team · Attendance"
        title="Attendance"
        description="Review arrivals and departures across your team, day by day."
        actions={
          <RefreshButton label="Refresh attendance" isFetching={attendanceQuery.isFetching || overtimeQuery.isFetching || employeesQuery.isFetching} onRefresh={() => void refreshAttendance()} />
        }
      />

      <section className="surface-solid mb-4 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-900/[0.05] px-3 py-2 sm:px-4">
          <button
            aria-label="Previous month"
            disabled={selectedMonth <= minMonth}
            onClick={() => {
              const date = fromKey(`${selectedMonth}-01`);
              date.setMonth(date.getMonth() - 1);
              changeMonth(monthKey(date));
            }}
            className="grid h-7 w-7 place-items-center rounded-lg border border-slate-900/[0.07] bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:opacity-30"
          >
            <ChevronLeft size={15} />
          </button>
          <div className="text-center leading-tight">
            <span className="block text-[9px] font-medium text-slate-400">Select month</span>
            <strong className="block font-display text-xs font-bold tracking-tight text-slate-900">{monthLabel}</strong>
          </div>
          <button
            aria-label="Next month"
            disabled={selectedMonth >= today.slice(0, 7)}
            onClick={() => {
              const date = fromKey(`${selectedMonth}-01`);
              date.setMonth(date.getMonth() + 1);
              changeMonth(monthKey(date));
            }}
            className="grid h-7 w-7 place-items-center rounded-lg border border-slate-900/[0.07] bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:opacity-30"
          >
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="scrollbar-slim flex snap-x gap-1.5 overflow-x-auto px-3 py-2.5 sm:px-4" aria-label="Choose attendance date">
          {dates.map(value => {
            const date = fromKey(value);
            const selected = value === selectedDate;
            const isToday = value === today;
            return (
              <button
                key={value}
                onClick={() => setSelectedDate(value)}
                aria-pressed={selected}
                className={`relative flex min-w-[42px] shrink-0 snap-start flex-col items-center gap-0.5 rounded-lg border px-2 py-1.5 transition-all duration-200 ${
                  selected
                    ? 'border-indigo-700/40 bg-gradient-to-b from-[#6f67ff] to-[#5047e0] text-white shadow-[0_4px_10px_-6px_rgba(79,70,229,.55)]'
                    : 'border-slate-900/[0.07] bg-white text-slate-500 hover:border-indigo-200 hover:bg-indigo-50/60'
                }`}
              >
                <span className={`text-[8px] font-semibold uppercase leading-none tracking-wide ${selected ? 'text-indigo-100' : 'text-slate-400'}`}>
                  {new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(date)}
                </span>
                <span className="text-[13px] font-bold leading-none">{date.getDate()}</span>
                {isToday && <span className={`absolute right-1 top-1 h-1 w-1 rounded-full ${selected ? 'bg-emerald-300' : 'bg-emerald-500'}`} />}
              </button>
            );
          })}
        </div>
      </section>

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {stats.map(stat => (
          <StatCard key={stat.label} label={stat.label} value={loading ? '—' : stat.value} hint={stat.hint} icon={stat.icon} tone={stat.tone} />
        ))}
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title={new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(fromKey(selectedDate))}
          description="All employees assigned for this date"
          icon={<CalendarDays size={17} />}
          actions={<Badge tone={loading ? 'neutral' : 'brand'}>{loading ? 'Loading' : `${groups.length} ${groups.length === 1 ? 'employee' : 'employees'}`}</Badge>}
        />
        {loading ? (
          <div className="space-y-2.5 p-4">
            {[1, 2, 3].map(index => <div key={index} className="skeleton h-[70px] rounded-2xl" />)}
          </div>
        ) : groups.length ? (
          <div className="grid gap-2.5 p-3 sm:p-4 lg:grid-cols-2">
            {groups.map(group => {
              const day = dayStatus(group);
              return (
                <article key={group.employeeId} className="rounded-xl border border-slate-900/[0.07] bg-white p-3 shadow-[0_1px_2px_rgba(19,23,46,.03)]">
                  <div className="flex items-center gap-3">
                    <Avatar name={group.employeeName} imageUrl={group.avatarUrl} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <strong className="truncate text-[13px] font-semibold text-slate-900">{group.employeeName}</strong>
                        {group.shifts.length > 1 && <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">{group.shifts.length} shifts</span>}
                      </div>
                      <span className="mt-0.5 block truncate text-[10.5px] text-slate-400">{group.designation || 'Employee'}{group.overtime.length ? ` · ${group.overtime.length} OT` : ''}</span>
                    </div>
                    <Badge tone={day.tone} dot>{day.label}</Badge>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    {group.shifts.map(shift => {
                      const status = shiftStatus(shift);
                      const canManuallyMark = todaySelected
                        && !shift.finalizedAt
                        && shift.attendanceStatus !== 'LEAVE'
                        && shift.attendanceStatus !== 'HOLIDAY'
                        && shift.attendanceStatus !== 'OFF_DAY';
                      return (
                        <div key={shift.assignmentId} className="rounded-lg border border-slate-900/[0.06] bg-slate-50/60 px-2.5 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] font-semibold text-slate-700">{shift.shiftName}</span>
                            <Badge tone={status.tone} dot>{status.label}</Badge>
                          </div>
                          <div className="mt-1.5 grid grid-cols-3 gap-2 text-[10px]">
                            <div className="min-w-0">
                              <span className="block text-[9px] uppercase tracking-wide text-slate-400">Scheduled</span>
                              <strong className="block truncate font-semibold tabular-nums text-slate-700">{fmtTime(shift.scheduledStart)}–{fmtTime(shift.scheduledEnd)}</strong>
                            </div>
                            <div className="min-w-0">
                              <span className="block text-[9px] uppercase tracking-wide text-slate-400">In</span>
                              <strong className={`block truncate font-semibold tabular-nums ${shift.clockInAt ? 'text-slate-800' : 'text-slate-300'}`}>{shift.clockInAt ? fmtTime(shift.clockInAt) : '—'}</strong>
                            </div>
                            <div className="min-w-0">
                              <span className="block text-[9px] uppercase tracking-wide text-slate-400">Out</span>
                              <strong className={`block truncate font-semibold tabular-nums ${shift.clockOutAt ? 'text-slate-800' : 'text-slate-300'}`}>{shift.clockOutAt ? fmtTime(shift.clockOutAt) : '—'}</strong>
                            </div>
                          </div>
                          {canManuallyMark && (
                            <div className="mt-2 flex justify-end">
                              <button type="button" onClick={() => setManualShift(shift)} className="btn-ghost h-7 px-2.5 text-[9px]">
                                <CheckCircle2 size={12} /> Manual mark
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {group.overtime.map(entry => (
                      <div key={entry.id} className="rounded-lg border border-indigo-900/[0.08] bg-indigo-50/50 px-2.5 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-indigo-800">
                            <Timer size={12} className="shrink-0" />
                            <span className="truncate">Overtime · {formatMinutes(overtimeMinutes(entry))}</span>
                          </span>
                          <Badge tone={overtimeStatusTone(entry.status)} dot>{overtimeStatusLabel[entry.status]}</Badge>
                        </div>
                        <div className="mt-1.5 grid grid-cols-3 gap-2 text-[10px]">
                          <div className="min-w-0">
                            <span className="block text-[9px] uppercase tracking-wide text-indigo-400">Scheduled</span>
                            <strong className="block truncate font-semibold tabular-nums text-indigo-900">{fmtTime(entry.scheduledStart)}–{fmtTime(entry.scheduledEnd)}</strong>
                          </div>
                          <div className="min-w-0">
                            <span className="block text-[9px] uppercase tracking-wide text-indigo-400">In</span>
                            <strong className={`block truncate font-semibold tabular-nums ${entry.actualStart ? 'text-indigo-900' : 'text-indigo-300'}`}>{entry.actualStart ? fmtTime(entry.actualStart) : '—'}</strong>
                          </div>
                          <div className="min-w-0">
                            <span className="block text-[9px] uppercase tracking-wide text-indigo-400">Out</span>
                            <strong className={`block truncate font-semibold tabular-nums ${entry.actualEnd ? 'text-indigo-900' : 'text-indigo-300'}`}>{entry.actualEnd ? fmtTime(entry.actualEnd) : '—'}</strong>
                          </div>
                        </div>
                        {todaySelected && (entry.status === 'SCHEDULED' || entry.status === 'IN_PROGRESS') && (
                          <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                            {entry.status === 'SCHEDULED' && (
                              <button type="button" disabled={busyOvertimeId === entry.id} onClick={() => void startOvertime(entry)} className="btn-ghost h-7 px-2.5 text-[9px] disabled:opacity-40">
                                <Play size={11} /> Start
                              </button>
                            )}
                            <button type="button" onClick={() => setManualOvertime(entry)} className="btn-ghost h-7 px-2.5 text-[9px]">
                              <CheckCircle2 size={12} /> Complete manually
                            </button>
                            {entry.status === 'SCHEDULED' && (
                              <button type="button" onClick={() => setCancellingOvertime(entry)} className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[9px] font-semibold text-rose-600 transition hover:bg-rose-50">
                                <XCircle size={12} /> Cancel
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-4">
            <Empty icon={<CalendarDays size={21} />} title="No assignments for this date" detail="No employees are scheduled on the selected day." />
          </div>
        )}
      </section>
      {manualShift && (
        <ManualAttendanceDialog
          row={manualShift}
          today={today}
          timeZone={data.premises.timezone}
          onClose={() => setManualShift(null)}
          onSaved={refreshAttendance}
        />
      )}
      {manualOvertime && (
        <ManualOvertimeCompletionDialog
          overtime={manualOvertime}
          employeeName={groups.find(group => group.employeeId === manualOvertime.employeeId)?.employeeName ?? 'Employee'}
          timeZone={data.premises.timezone}
          onClose={() => setManualOvertime(null)}
          onSaved={refreshAttendance}
        />
      )}
      {cancellingOvertime && (
        <CancelOvertimeDialog
          overtime={cancellingOvertime}
          employeeName={groups.find(group => group.employeeId === cancellingOvertime.employeeId)?.employeeName ?? 'Employee'}
          onClose={() => setCancellingOvertime(null)}
          onCancelled={refreshAttendance}
        />
      )}
    </div>
  );
}
