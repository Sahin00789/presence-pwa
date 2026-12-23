import type { EmployeeAttendanceHistory, EmployeeAttendanceRecord } from '../../../app/types';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CalendarMinus, CalendarOff, CircleCheck, CircleX, Clock3, LogIn, LogOut, PartyPopper, Timer, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Badge, MonthSelector } from '../../shared/Components';
import { formatMinutes } from '../../shared/overtime';
import type { EmployeeFormRecord } from './EmployeeFormDialog';

function fmtDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
}
function fmtTime(value: string | null) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}
function fmtMonth(month: string) {
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T12:00:00Z`));
}
function statusTone(status: string) {
  switch (status) {
    case 'PRESENT': return 'success' as const;
    case 'HALF_SHIFT': return 'warning' as const;
    case 'ABSENT': return 'danger' as const;
    case 'LEAVE': return 'info' as const;
    case 'PENDING': return 'neutral' as const;
    case 'SCHEDULED': return 'brand' as const;
    case 'COMPLETED': return 'success' as const;
    case 'APPROVED': return 'brand' as const;
    case 'RECORDED': return 'neutral' as const;
    default: return 'neutral' as const;
  }
}
function lateMinutesOf(record: EmployeeAttendanceRecord) {
  if ((record.eventType !== 'SHIFT' && record.eventType !== 'OVERTIME') || !record.clockInAt || !record.scheduledStart) return 0;
  return Math.max(0, Math.round((new Date(record.clockInAt).getTime() - new Date(record.scheduledStart).getTime()) / 60000));
}
function earlyMinutesOf(record: EmployeeAttendanceRecord) {
  if ((record.eventType !== 'SHIFT' && record.eventType !== 'OVERTIME') || !record.clockOutAt || !record.scheduledEnd) return 0;
  return Math.max(0, Math.round((new Date(record.scheduledEnd).getTime() - new Date(record.clockOutAt).getTime()) / 60000));
}
function isLate(record: EmployeeAttendanceRecord) {
  return lateMinutesOf(record) > 0;
}
function isEarlyDeparture(record: EmployeeAttendanceRecord) {
  return earlyMinutesOf(record) > 0;
}
function recordIcon(record: EmployeeAttendanceRecord) {
  if (record.eventType === 'OVERTIME') return <Timer size={14} />;
  if (record.eventType === 'HOLIDAY') return <PartyPopper size={14} />;
  if (record.eventType === 'OFF_DAY') return record.reason === 'PREMISES_OFFDAY' ? <CalendarOff size={14} /> : <CalendarMinus size={14} />;
  if (record.status === 'ABSENT') return <CircleX size={14} />;
  if (record.status === 'LEAVE') return <CalendarDays size={14} />;
  if (record.status === 'HALF_SHIFT') return <Clock3 size={14} />;
  if (record.status === 'PRESENT') return <CircleCheck size={14} />;
  return <Clock3 size={14} />;
}
function iconToneClass(record: EmployeeAttendanceRecord) {
  if (record.eventType === 'OVERTIME') return 'bg-amber-50 text-amber-600 ring-amber-200/70';
  if (record.eventType === 'HOLIDAY') return 'bg-sky-50 text-sky-600 ring-sky-200/70';
  if (record.eventType === 'OFF_DAY') return record.reason === 'PREMISES_OFFDAY' ? 'bg-slate-100 text-slate-500 ring-slate-200/70' : 'bg-teal-50 text-teal-600 ring-teal-200/70';
  if (record.status === 'ABSENT') return 'bg-rose-50 text-rose-600 ring-rose-200/70';
  if (record.status === 'LEAVE') return 'bg-sky-50 text-sky-600 ring-sky-200/70';
  if (record.status === 'HALF_SHIFT') return 'bg-amber-50 text-amber-600 ring-amber-200/70';
  if (record.status === 'PRESENT') return 'bg-emerald-50 text-emerald-600 ring-emerald-200/70';
  return 'bg-slate-50 text-slate-500 ring-slate-200/70';
}

type FilterKey = 'all' | 'present' | 'half_shift' | 'absent' | 'leave' | 'late' | 'early' | 'employee_off' | 'premises_off' | 'holiday' | 'overtime';

export function EmployeeAttendanceHistoryDialog({
  employee,
  today,
  onClose,
}: {
  employee: EmployeeFormRecord;
  today?: string;
  onClose: () => void;
}) {
  const currentMonth = (today ?? new Date().toISOString().slice(0, 10)).slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [filter, setFilter] = useState<FilterKey>('all');
  const query = useQuery({
    queryKey: queryKeys.ownerEmployeeAttendance(employee.id, month),
    queryFn: () => api<EmployeeAttendanceHistory>(`/owner/employees/${employee.id}/attendance?month=${encodeURIComponent(month)}`),
  });

  useEffect(() => {
    if (query.error) toast.error(query.error instanceof Error ? query.error.message : 'Could not load attendance history.');
  }, [query.error]);

  const data = query.data;
  const records = data?.records ?? [];
  const summary = data?.summary;

  const analytics = useMemo(() => {
    const trackedRecords = records.filter(r => r.eventType === 'SHIFT' || r.eventType === 'OVERTIME');
    return {
      late: trackedRecords.filter(isLate).length,
      earlyDeparture: trackedRecords.filter(isEarlyDeparture).length,
      workedMinutes: trackedRecords.reduce((sum, r) => sum + (r.workedMinutes ?? 0), 0),
    };
  }, [records]);

  const filters = useMemo(() => {
    const defs: { key: FilterKey; label: string; count: number; match: (r: EmployeeAttendanceRecord) => boolean }[] = [
      { key: 'all', label: 'All', count: records.length, match: () => true },
      { key: 'present', label: 'Present', count: summary?.present ?? 0, match: r => r.eventType === 'SHIFT' && r.status === 'PRESENT' },
      { key: 'late', label: 'Late coming', count: analytics.late, match: isLate },
      { key: 'early', label: 'Early departure', count: analytics.earlyDeparture, match: isEarlyDeparture },
      { key: 'half_shift', label: 'Half shift', count: summary?.halfShift ?? 0, match: r => r.eventType === 'SHIFT' && r.status === 'HALF_SHIFT' },
      { key: 'absent', label: 'Absent', count: summary?.absent ?? 0, match: r => r.eventType === 'SHIFT' && r.status === 'ABSENT' },
      { key: 'leave', label: 'Leave', count: summary?.leave ?? 0, match: r => r.eventType === 'SHIFT' && r.status === 'LEAVE' },
      { key: 'employee_off', label: 'Employee off', count: summary?.offDays.employee ?? 0, match: r => r.eventType === 'OFF_DAY' && r.reason !== 'PREMISES_OFFDAY' },
      { key: 'premises_off', label: 'Premises off', count: summary?.offDays.premises ?? 0, match: r => r.eventType === 'OFF_DAY' && r.reason === 'PREMISES_OFFDAY' },
      { key: 'holiday', label: 'Holiday', count: summary?.holidays ?? 0, match: r => r.eventType === 'HOLIDAY' },
      { key: 'overtime', label: 'Overtime', count: summary?.overtime ?? 0, match: r => r.eventType === 'OVERTIME' },
    ];
    return defs;
  }, [records, summary, analytics]);

  const visibleRecords = useMemo(() => {
    const active = filters.find(f => f.key === filter) ?? filters[0];
    return records.filter(active.match);
  }, [records, filters, filter]);

  const grouped = useMemo(() => {
    const map = new Map<string, EmployeeAttendanceRecord[]>();
    for (const record of visibleRecords) {
      const list = map.get(record.workDate) ?? [];
      list.push(record);
      map.set(record.workDate, list);
    }
    return [...map.entries()];
  }, [visibleRecords]);

  const startMonth = employee.joiningDate?.slice(0, 7) ?? currentMonth;

  return (
    <div className="fixed inset-0 z-[75] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="attendance-history-title" className="animate-rise max-h-[90dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-3.5 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-3xl sm:rounded-[18px] sm:p-4">
        <header className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar name={employee.fullName} imageUrl={employee.avatarUrl} size="md" />
            <div className="min-w-0">
              <h2 id="attendance-history-title" className="truncate font-display text-base font-extrabold tracking-tight text-slate-950 sm:text-lg">{employee.fullName}</h2>
              <p className="mt-0.5 truncate text-[10px] text-slate-500">
                <span className="font-mono text-[9.5px]">{employee.employeeCode}</span> · Attendance history
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close attendance history" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={16} /></button>
        </header>

        <div className="mt-3 rounded-xl border border-slate-200/80 bg-white px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-600"><CalendarDays size={12} /> {fmtMonth(month)}</span>
            <span className="text-[9px] font-medium text-slate-400">Select month</span>
          </div>
          <MonthSelector value={month} max={currentMonth} start={startMonth} onChange={setMonth} label="Select attendance month" variant="inline" />
        </div>

        <section className="mt-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 bg-slate-50/60 px-3 py-2">
            <span className="text-[10px] font-semibold text-slate-700">Monthly attendance · {fmtMonth(month)}</span>
            <Badge tone="neutral">{query.isLoading ? 'Loading' : `${visibleRecords.length} ${visibleRecords.length === 1 ? 'record' : 'records'}`}</Badge>
          </div>
          <div className="border-b border-slate-200/60 px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter attendance records">
              {filters.map(item => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={filter === item.key}
                  onClick={() => setFilter(item.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                    filter === item.key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none ${filter === item.key ? 'bg-white/20 text-white' : 'bg-white text-slate-500'}`}>{item.count}</span>
                </button>
              ))}
            </div>
          </div>
          {query.isLoading ? (
            <div className="space-y-2 p-3">{[1,2,3,4].map(i => <div key={i} className="skeleton h-12 rounded-lg" />)}</div>
          ) : grouped.length ? (
            <div className="divide-y divide-slate-100">
              {grouped.map(([date, items]) => (
                <div key={date} className="px-3 py-2">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <strong className="text-[11px] font-semibold text-slate-800">{fmtDate(date)}</strong>
                    <span className="text-[9px] text-slate-400">{items.length} {items.length === 1 ? 'entry' : 'entries'}</span>
                  </div>
                  <div className="space-y-1.5">
                    {items.map(record => {
                      const lateMinutes = lateMinutesOf(record);
                      const earlyMinutes = earlyMinutesOf(record);
                      const late = lateMinutes > 0;
                      const early = earlyMinutes > 0;
                      const dayEvent = record.eventType === 'OFF_DAY' || record.eventType === 'HOLIDAY';
                      return (
                        <div key={`${record.eventType}-${record.assignmentId}`} className="flex items-start gap-2.5 rounded-lg bg-slate-50 px-2.5 py-2 ring-1 ring-inset ring-slate-200/60">
                          <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ring-1 ring-inset ${iconToneClass(record)}`}>
                            {recordIcon(record)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10.5px] font-semibold text-slate-800">{record.shiftName}</span>
                                  <Badge tone={statusTone(record.status)}>{record.status.replace(/_/g, ' ')}</Badge>
                                  {late && <Badge tone="warning">Late in {lateMinutes}m</Badge>}
                                  {early && <Badge tone="danger">Early out {earlyMinutes}m</Badge>}
                                </div>
                                {!dayEvent && (
                                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] text-slate-500">
                                    <span className="inline-flex items-center gap-1"><Clock3 size={10} className="text-slate-400" /> {fmtTime(record.scheduledStart)} - {fmtTime(record.scheduledEnd)}</span>
                                    {record.clockInAt && (
                                      <span className={`inline-flex items-center gap-1 ${late ? 'font-semibold text-rose-600' : ''}`}>
                                        <LogIn size={10} className={late ? 'text-rose-500' : 'text-emerald-500'} />
                                        In {fmtTime(record.clockInAt)}
                                      </span>
                                    )}
                                    {record.clockOutAt && (
                                      <span className={`inline-flex items-center gap-1 ${early ? 'font-semibold text-rose-600' : ''}`}>
                                        <LogOut size={10} className={early ? 'text-rose-500' : 'text-slate-400'} />
                                        Out {fmtTime(record.clockOutAt)}
                                      </span>
                                    )}
                                    {!record.clockInAt && !record.clockOutAt && <span className="text-slate-400">No clock-in/out</span>}
                                    {late && <span className="font-medium text-amber-700">Late in {lateMinutes}m</span>}
                                    {early && <span className="font-medium text-rose-600">Early out {earlyMinutes}m</span>}
                                    {record.workedMinutes != null && <span className="font-medium text-slate-600">Worked {formatMinutes(record.workedMinutes)}</span>}
                                  </div>
                                )}
                                {dayEvent && (
                                  <p className="mt-1 text-[9.5px] text-slate-500">
                                    {record.reason ? record.reason.replace(/_/g, ' ').toLowerCase().replace(/^\w/, l => l.toUpperCase()) : 'Full day'}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 ring-1 ring-inset ring-slate-200/70">
                                {record.eventType.replace(/_/g, ' ')}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 px-3 py-8 text-center">
              <CalendarDays size={16} className="text-slate-400" />
              <span className="text-[11px] text-slate-500">No records for this filter in {fmtMonth(month)}.</span>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
