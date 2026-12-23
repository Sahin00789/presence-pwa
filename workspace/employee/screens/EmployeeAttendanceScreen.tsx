import { useMemo } from 'react';
import { CalendarDays, CalendarMinus, CalendarOff, CircleCheck, CircleX, Clock3, PartyPopper, Timer } from 'lucide-react';
import { Badge, Empty, MonthSelector, PageHeader, RefreshButton, SectionHeader } from '../../shared/Components';
import { formatMinutes } from '../../shared/overtime';
import type { EmployeeAttendanceHistory } from '../../../app/types';

type AttendanceRecord = EmployeeAttendanceHistory['records'][number];

export type AttendanceFilter = 'all' | 'present' | 'late' | 'earlyDeparture' | 'halfShift' | 'absent' | 'leave' | 'employeeOffDay' | 'premisesOffDay' | 'holiday' | 'overtime';

function statusTone(status: string | null): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'PRESENT': return 'success';
    case 'HALF_SHIFT':
    case 'PENDING': return 'warning';
    case 'ABSENT': return 'danger';
    case 'LEAVE':
    case 'HOLIDAY':
    case 'OFF_DAY': return 'info';
    default: return 'neutral';
  }
}

function statusLabel(status: string | null, fallback: string) {
  return status ? status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, letter => letter.toUpperCase()) : fallback;
}

function lateMinutesOf(record: AttendanceRecord) {
  if ((record.eventType !== 'SHIFT' && record.eventType !== 'OVERTIME') || !record.clockInAt || !record.scheduledStart) return 0;
  return Math.max(0, Math.round((new Date(record.clockInAt).getTime() - new Date(record.scheduledStart).getTime()) / 60000));
}

function earlyMinutesOf(record: AttendanceRecord) {
  if ((record.eventType !== 'SHIFT' && record.eventType !== 'OVERTIME') || !record.clockOutAt || !record.scheduledEnd) return 0;
  return Math.max(0, Math.round((new Date(record.scheduledEnd).getTime() - new Date(record.clockOutAt).getTime()) / 60000));
}

function recordIcon(record: AttendanceRecord) {
  if (record.eventType === 'OVERTIME') return <Timer size={15} />;
  if (record.eventType === 'HOLIDAY') return <PartyPopper size={15} />;
  if (record.eventType === 'OFF_DAY') return record.reason === 'PREMISES_OFFDAY' ? <CalendarOff size={15} /> : <CalendarMinus size={15} />;
  if (record.status === 'ABSENT') return <CircleX size={15} />;
  if (record.status === 'LEAVE') return <CalendarDays size={15} />;
  if (record.status === 'HALF_SHIFT') return <Clock3 size={15} />;
  if (record.status === 'PRESENT') return <CircleCheck size={15} />;
  return <Clock3 size={15} />;
}

function iconToneClass(record: AttendanceRecord) {
  if (record.eventType === 'OVERTIME') return 'bg-amber-50 text-amber-600 ring-amber-200/70';
  if (record.eventType === 'HOLIDAY') return 'bg-sky-50 text-sky-600 ring-sky-200/70';
  if (record.eventType === 'OFF_DAY') return record.reason === 'PREMISES_OFFDAY' ? 'bg-slate-100 text-slate-500 ring-slate-200/70' : 'bg-teal-50 text-teal-600 ring-teal-200/70';
  if (record.status === 'ABSENT') return 'bg-rose-50 text-rose-600 ring-rose-200/70';
  if (record.status === 'LEAVE') return 'bg-sky-50 text-sky-600 ring-sky-200/70';
  if (record.status === 'HALF_SHIFT') return 'bg-amber-50 text-amber-600 ring-amber-200/70';
  if (record.status === 'PRESENT') return 'bg-emerald-50 text-emerald-600 ring-emerald-200/70';
  return 'bg-slate-50 text-slate-500 ring-slate-200/70';
}

export default function EmployeeAttendanceScreen({
  month,
  maxMonth,
  startMonth,
  onMonthChange,
  history,
  loading,
  timeZone,
  filter,
  onFilterChange,
  isRefreshing = false,
  onRefresh,
}: {
  month: string;
  maxMonth: string;
  startMonth?: string;
  onMonthChange: (month: string) => void;
  history?: EmployeeAttendanceHistory;
  loading: boolean;
  timeZone: string;
  filter: AttendanceFilter;
  onFilterChange: (filter: AttendanceFilter) => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}) {
  const records = history?.records ?? [];
  const summary = history?.summary;
  const filters: Array<{ id: AttendanceFilter; label: string; count: number; status?: string; eventType?: AttendanceRecord['eventType']; reason?: string; match?: (record: AttendanceRecord) => boolean }> = [
    { id: 'all', label: 'All', count: records.length },
    { id: 'present', label: 'Present', count: summary?.present ?? 0, status: 'PRESENT' },
    { id: 'late', label: 'Late coming', count: records.filter(record => lateMinutesOf(record) > 0).length, match: record => lateMinutesOf(record) > 0 },
    { id: 'earlyDeparture', label: 'Early departure', count: records.filter(record => earlyMinutesOf(record) > 0).length, match: record => earlyMinutesOf(record) > 0 },
    { id: 'halfShift', label: 'Half shift', count: summary?.halfShift ?? 0, status: 'HALF_SHIFT' },
    { id: 'absent', label: 'Absent', count: summary?.absent ?? 0, status: 'ABSENT' },
    { id: 'leave', label: 'Leave', count: summary?.leave ?? 0, status: 'LEAVE' },
    { id: 'employeeOffDay', label: 'My off day', count: records.filter(record => record.eventType === 'OFF_DAY' && record.reason !== 'PREMISES_OFFDAY').length, eventType: 'OFF_DAY', reason: 'EMPLOYEE_OFFDAY' },
    { id: 'premisesOffDay', label: 'Premises off day', count: records.filter(record => record.eventType === 'OFF_DAY' && record.reason === 'PREMISES_OFFDAY').length, eventType: 'OFF_DAY', reason: 'PREMISES_OFFDAY' },
    { id: 'holiday', label: 'Holiday', count: records.filter(record => record.eventType === 'HOLIDAY').length, eventType: 'HOLIDAY' },
    { id: 'overtime', label: 'Overtime', count: records.filter(record => record.eventType === 'OVERTIME').length, eventType: 'OVERTIME' },
  ];
  const selectedFilter = filters.find(option => option.id === filter);
  const filteredRecords = filter === 'all' ? records : records.filter(record => {
    if (selectedFilter?.match) return selectedFilter.match(record);
    if (selectedFilter?.status) return record.eventType === 'SHIFT' && selectedFilter.status === record.status;
    return selectedFilter?.eventType === record.eventType
      && (!selectedFilter.reason
        || (selectedFilter.reason === 'EMPLOYEE_OFFDAY'
          ? record.reason !== 'PREMISES_OFFDAY'
          : record.reason === selectedFilter.reason));
  });
  const groups = useMemo(() => {
    const grouped = new Map<string, typeof filteredRecords>();
    for (const record of filteredRecords) {
      const rows = grouped.get(record.workDate) ?? [];
      rows.push(record);
      grouped.set(record.workDate, rows);
    }
    return [...grouped.entries()].map(([date, rows]) => ({ date, records: rows })).sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredRecords]);
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${month}-01T12:00:00Z`));
  const fmtDate = (value: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(`${value}T12:00:00Z`));
  const fmtTime = (value: string) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value));

  return (
    <div className="space-y-3">
      <PageHeader
        title="Attendance"
        headerActions={onRefresh ? <RefreshButton label="Refresh attendance" isFetching={isRefreshing} onRefresh={onRefresh} /> : undefined}
      />
      <MonthSelector value={month} max={maxMonth} onChange={onMonthChange} label="Select attendance month" start={startMonth} theme="employee" />

      <div className="flex snap-x gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter attendance history">
        {filters.map(option => {
          const selected = filter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onFilterChange(option.id)}
              className={`inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                selected ? 'border-teal-700 bg-teal-700 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-200 hover:bg-teal-50/70 hover:text-teal-800'
              }`}
            >
              <span>{option.label}</span>
              <span className={`tabular-nums ${selected ? 'text-teal-100' : 'text-slate-400'}`}>{option.count}</span>
            </button>
          );
        })}
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Attendance history"
          description={loading ? `Loading ${monthLabel}` : `Grouped by day · ${monthLabel}`}
          icon={<Clock3 size={17} />}
          actions={<Badge tone="neutral">{loading ? 'Loading' : `${filteredRecords.length} entries`}</Badge>}
        />
        {loading ? (
          <div className="space-y-2 p-3">{[1, 2, 3].map(index => <div key={index} className="skeleton h-14 rounded-xl" />)}</div>
        ) : groups.length ? (
          <div className="space-y-2 bg-slate-50/70 p-2.5 sm:p-3">
            {groups.map(group => (
              <div key={group.date} className="overflow-hidden rounded-lg border border-slate-200/80 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-teal-50/80 to-slate-50 px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-teal-700 ring-1 ring-inset ring-teal-900/[0.06]"><CalendarDays size={13} /></span>
                    <span className="truncate text-[11px] font-bold text-slate-800">{fmtDate(group.date)}</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-200/80">
                    {group.records.length} {group.records.length === 1 ? 'shift' : 'shifts'}
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {group.records.map(row => {
                    const tone = statusTone(row.status);
                    const eventLabel = row.eventType === 'SHIFT' ? 'Shift' : row.eventType === 'OVERTIME' ? 'Overtime' : row.eventType === 'OFF_DAY' ? 'Off day' : 'Holiday';
                    const eventTone = row.eventType === 'OVERTIME' ? 'warning' : row.eventType === 'HOLIDAY' ? 'info' : 'neutral';
                    const lateMinutes = lateMinutesOf(row);
                    const earlyMinutes = earlyMinutesOf(row);
                    return (
                      <div key={row.assignmentId} className="flex items-center gap-2.5 px-3 py-2 transition hover:bg-slate-50/80">
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md ring-1 ring-inset ${iconToneClass(row)}`}>
                          {recordIcon(row)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-[12px] font-semibold text-slate-900">{row.shiftName}</span>
                            <Badge tone={eventTone}>{eventLabel}</Badge>
                            {(row.eventType === 'SHIFT' || row.eventType === 'OVERTIME') && <Badge tone={tone}>{statusLabel(row.status, 'Recorded')}</Badge>}
                            {lateMinutes > 0 && <Badge tone="warning">Late in {lateMinutes}m</Badge>}
                            {earlyMinutes > 0 && <Badge tone="danger">Early out {earlyMinutes}m</Badge>}
                          </div>
                          <div className="mt-0.5 text-[10px] leading-4 text-slate-400">
                            {row.scheduledStart && row.scheduledEnd ? `${fmtTime(row.scheduledStart)} – ${fmtTime(row.scheduledEnd)}` : 'Full day'}
                            {row.clockInAt ? ` · In ${fmtTime(row.clockInAt)}` : ''}
                            {row.clockOutAt ? ` · Out ${fmtTime(row.clockOutAt)}` : ''}
                            {lateMinutes > 0 ? ` · Late in ${lateMinutes}m` : ''}
                            {earlyMinutes > 0 ? ` · Early out ${earlyMinutes}m` : ''}
                            {row.workedMinutes ? ` · Worked ${formatMinutes(row.workedMinutes)}` : ''}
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
          <div className="p-4">
            <Empty
              icon={<Clock3 size={21} />}
              title={filter === 'all' ? 'No attendance history' : `No ${filters.find(option => option.id === filter)?.label.toLowerCase()} history`}
              detail={filter === 'all' ? `No attendance records found for ${monthLabel}.` : `No matching attendance records found for ${monthLabel}.`}
            />
          </div>
        )}
      </section>
    </div>
  );
}
