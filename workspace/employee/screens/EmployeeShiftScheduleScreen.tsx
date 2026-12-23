import { CalendarDays, Clock3, Coins } from 'lucide-react';
import type { EmployeeDashboard } from '../../../app/types';
import { Badge, PageHeader, RefreshButton, SectionHeader } from '../../shared/Components';
import { money } from '../../shared/format';
import { formatMinutes } from '../../shared/overtime';

type ShiftPayRules = EmployeeDashboard['payRules']['shifts'][number];

export default function EmployeeShiftScheduleScreen({ data, isRefreshing = false, onRefresh }: { data: EmployeeDashboard; isRefreshing?: boolean; onRefresh?: () => void }) {
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const todayWeekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${data.date}T12:00:00Z`));
  const weeklyShifts = data.payRules.shifts;
  const shiftsByDay = new Map<string, ShiftPayRules[]>();
  weeklyShifts.forEach(shift => {
    const dayRows = shiftsByDay.get(shift.dayName) ?? [];
    shiftsByDay.set(shift.dayName, [...dayRows, shift]);
  });
  for (const dayRows of shiftsByDay.values()) {
    dayRows.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }
  const formatTime = (value: string) => new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(`1970-01-01T${value}Z`));
  const shiftPayRows = [
    { key: 'presentPay', label: 'Present', tone: 'bg-emerald-50/80 text-emerald-700' },
    { key: 'halfShiftPay', label: 'Half shift', tone: 'bg-amber-50/80 text-amber-700' },
    { key: 'absentPay', label: 'Absent', tone: 'bg-rose-50/80 text-rose-700' },
    { key: 'leavePay', label: 'Leave', tone: 'bg-sky-50/80 text-sky-700' },
  ] as const;

  return (
    <div className="space-y-3">
      <PageHeader
        title="My shifts"
        description="Your assigned shift schedule and time ranges."
        headerActions={onRefresh ? <RefreshButton label="Refresh my shifts" isFetching={isRefreshing} onRefresh={onRefresh} /> : undefined}
      />
      <section className="surface-solid overflow-hidden">
        <SectionHeader title="Weekly shifts" description="Assigned shift details by weekday" icon={<CalendarDays size={17} />} actions={<Badge tone="info">7 days</Badge>} />
        <div className="grid grid-cols-2 gap-2 border-b border-slate-900/[0.05] p-3">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200/70 bg-amber-50/60 px-3 py-2.5">
            <span className="text-[10px] font-semibold text-amber-800">Holiday pay</span>
            <strong className="text-[11px] font-bold tabular-nums text-amber-900">{money(data.payRules.holidayPayInr)}</strong>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-teal-200/70 bg-teal-50/60 px-3 py-2.5">
            <span className="text-[10px] font-semibold text-teal-800">Off day pay</span>
            <strong className="text-[11px] font-bold tabular-nums text-teal-900">{money(data.payRules.offDayPayInr)}</strong>
          </div>
        </div>
        <div className="grid gap-2 p-3">
          {weekdays.map(dayName => {
            const dayRows = shiftsByDay.get(dayName) ?? [];
            const isToday = dayName === todayWeekday;
            return (
              <article
                key={dayName}
                className={`min-h-36 rounded-xl border p-3 transition ${
                  isToday
                    ? 'border-teal-300/80 bg-gradient-to-br from-teal-50/90 to-white shadow-[0_8px_20px_-16px_rgba(13,148,136,.7)]'
                    : 'border-slate-900/[0.07] bg-white hover:border-teal-200 hover:bg-teal-50/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`text-[10px] font-bold uppercase tracking-[0.08em] ${isToday ? 'text-teal-700' : 'text-slate-400'}`}>
                      {dayName}
                    </p>
                  </div>
                  {isToday && <span className="h-2 w-2 rounded-full bg-teal-500 ring-4 ring-teal-100" />}
                </div>
                <div className="mt-3 space-y-2">
                  {dayRows.length ? dayRows.map(row => (
                    <div key={row.id} className="rounded-lg border border-slate-900/[0.06] bg-white/80 p-2.5">
                      <p className="truncate text-[11px] font-bold text-slate-800">{row.shiftName}</p>
                      <p className="mt-1 flex items-center gap-1 text-[9.5px] font-medium tabular-nums text-slate-500">
                        <Clock3 size={10} />
                        <span>{formatTime(row.startTime)}–{formatTime(row.endTime)}</span>
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-1">
                        <span className="flex items-center justify-between gap-1 rounded-md bg-indigo-50/80 px-2 py-1 text-[9px] font-medium text-indigo-700">
                          <span>Full shift min</span><strong>{formatMinutes(row.fullShiftThresholdMinutes)}</strong>
                        </span>
                        <span className="flex items-center justify-between gap-1 rounded-md bg-violet-50/80 px-2 py-1 text-[9px] font-medium text-violet-700">
                          <span>Half shift min</span><strong>{formatMinutes(row.halfShiftThresholdMinutes)}</strong>
                        </span>
                        {shiftPayRows.map(rule => (
                          <span key={rule.key} className={`flex items-center justify-between gap-1 rounded-md px-2 py-1 text-[9px] font-medium ${rule.tone}`}>
                            <span>{rule.label}</span><strong>{money(row[rule.key])}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  )) : (
                    <div className="flex h-14 items-end">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-1 text-[9.5px] font-semibold text-slate-500">
                        No shift
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
