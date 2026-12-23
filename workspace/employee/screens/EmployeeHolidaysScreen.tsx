import { CalendarHeart, CalendarDays } from 'lucide-react';
import type { EmployeeHoliday } from '../../../app/types';
import { Badge, Empty, PageHeader, RefreshButton, SectionHeader } from '../../shared/Components';

export default function EmployeeHolidaysScreen({ holidays, isRefreshing = false, onRefresh }: { holidays: EmployeeHoliday[]; isRefreshing?: boolean; onRefresh?: () => void }) {
  const rows = [...holidays].sort((a, b) => a.date.localeCompare(b.date));
  const formatDate = (value: string) => new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));

  return (
    <div className="space-y-3">
      <PageHeader
        title="Holidays"
        description="Upcoming organization holidays."
        headerActions={onRefresh ? <RefreshButton label="Refresh holidays" isFetching={isRefreshing} onRefresh={onRefresh} /> : undefined}
      />
      <section className="surface-solid overflow-hidden">
        <SectionHeader title="Upcoming holidays" icon={<CalendarHeart size={17} />} actions={<Badge tone="info">{rows.length}</Badge>} />
        {rows.length ? (
          <div className="divide-y divide-slate-900/[0.05]">
            {rows.map(holiday => (
              <article key={holiday.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/70">
                  <CalendarDays size={17} />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-semibold text-slate-900">{holiday.name}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">{formatDate(holiday.date)}</div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="p-3"><Empty icon={<CalendarHeart size={21} />} title="No upcoming holidays" detail="Organization holidays will appear here when they are scheduled." /></div>
        )}
      </section>
    </div>
  );
}
