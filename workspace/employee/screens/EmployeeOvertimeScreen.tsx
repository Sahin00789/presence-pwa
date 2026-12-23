import { CalendarClock, Clock3, Timer } from 'lucide-react';
import type { OvertimeAssignment } from '../../../app/types';
import { Badge, Empty, PageHeader, RefreshButton, SectionHeader } from '../../shared/Components';
import { SecondaryScreenHeaderActions, useSecondaryScreenHeader } from '../../shared/layouts/SecondaryScreenHeaderContext';

export default function EmployeeOvertimeScreen({
  rows,
  loading,
  refreshing,
  timeZone,
  onRefresh,
}: {
  rows: OvertimeAssignment[];
  loading: boolean;
  refreshing: boolean;
  timeZone: string;
  onRefresh: () => void;
}) {
  const secondaryHeader = useSecondaryScreenHeader();
  const refreshButton = <RefreshButton label="Refresh overtime" isFetching={refreshing} onRefresh={onRefresh} />;
  const sortedRows = [...rows].sort((a, b) => b.workDate.localeCompare(a.workDate) || b.scheduledStart.localeCompare(a.scheduledStart));
  const formatDate = (value: string) => new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
  const formatTime = (value: string) => new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).format(new Date(value));
  const statusTone = (status: OvertimeAssignment['status']) => {
    switch (status) {
      case 'COMPLETED': return 'success';
      case 'IN_PROGRESS': return 'info';
      case 'SCHEDULED': return 'warning';
      case 'CANCELLED': return 'neutral';
    }
  };

  return (
    <div className="space-y-3">
      <PageHeader title="Overtime" description="Your assigned overtime sessions and scheduled hours." />
      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Assigned overtime"
          description="Scheduled and completed overtime"
          icon={<Timer size={17} />}
          actions={
            <>
              <Badge tone="neutral">{rows.length} total</Badge>
              {secondaryHeader ? <SecondaryScreenHeaderActions>{refreshButton}</SecondaryScreenHeaderActions> : refreshButton}
            </>
          }
        />
        {loading ? (
          <div className="space-y-2.5 p-4">{[1, 2, 3].map(index => <div key={index} className="skeleton h-16 rounded-xl" />)}</div>
        ) : sortedRows.length ? (
          <div className="divide-y divide-slate-900/[0.05]">
            {sortedRows.map(row => (
              <article key={row.id} className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50/60 sm:px-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/70">
                  <CalendarClock size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[12px] font-semibold text-slate-900">{row.notes?.trim() || 'Overtime'}</span>
                    <Badge tone={statusTone(row.status)}>{row.status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, letter => letter.toUpperCase())}</Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400">
                    <span>{formatDate(row.workDate)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-slate-600">
                      <Clock3 size={11} /> {formatTime(row.scheduledStart)} – {formatTime(row.scheduledEnd)}
                    </span>
                    {row.actualStart && row.actualEnd && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Worked {formatTime(row.actualStart)} – {formatTime(row.actualEnd)}</span>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="p-3"><Empty icon={<Timer size={21} />} title="No overtime assigned" detail="Any overtime assigned to you will appear here with its scheduled hours." /></div>
        )}
      </section>
    </div>
  );
}
