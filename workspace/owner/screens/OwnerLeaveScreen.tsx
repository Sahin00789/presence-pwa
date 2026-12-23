import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarClock,
  CalendarOff,
  CheckCircle2,
  Hourglass,
  Search,
  UserRound,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Badge, Empty, PageHeader, RefreshButton, SectionHeader, StatCard } from '../../shared/Components';
import { formatLeaveDate, leaveStatusDot, leaveStatusLabel, leaveStatusTone } from '../../shared/leave';
import type { LeaveRequest, LeaveStatus } from '../../../app/types';
import { ReviewLeaveDialog } from '../modals/ReviewLeaveDialog';

type StatusFilter = 'ALL' | LeaveStatus;

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function OwnerLeaveScreen({ timeZone }: { timeZone: string }) {
  const leaveQuery = useQuery({
    queryKey: queryKeys.ownerLeave,
    queryFn: () => api<LeaveRequest[]>('/owner/leave'),
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PENDING');
  const [search, setSearch] = useState('');
  const [review, setReview] = useState<{ leave: LeaveRequest; decision: 'APPROVED' | 'REJECTED' } | null>(null);

  const rows = leaveQuery.data ?? [];

  useEffect(() => {
    if (leaveQuery.error) {
      toast.error(leaveQuery.error instanceof Error ? leaveQuery.error.message : 'Could not load leave requests.');
    }
  }, [leaveQuery.error]);

  const pending = rows.filter(row => row.status === 'PENDING');
  const approved = rows.filter(row => row.status === 'APPROVED');
  const rejected = rows.filter(row => row.status === 'REJECTED');
  const term = search.trim().toLowerCase();

  const visible = useMemo(() => {
    return rows.filter(row => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (!term) return true;
      return `${row.employeeName} ${row.employeeCode} ${row.shiftName} ${row.premisesName} ${row.reason} ${row.reviewRemarks ?? ''}`.toLowerCase().includes(term);
    });
  }, [rows, statusFilter, term]);

  const fmtDateTime = (value: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value));

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow="Team · Leave"
        title="Leave requests"
        description="Review employee leave requests. Approving marks the shift as leave and posts leave pay to the ledger."
        headerActions={
          <RefreshButton label="Refresh leave requests" isFetching={leaveQuery.isFetching} onRefresh={() => void leaveQuery.refetch()} />
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard label="Pending" value={pending.length} hint="Awaiting your review" icon={<Hourglass size={16} />} tone="warning" />
        <StatCard label="Approved" value={approved.length} hint="Leave marked on attendance" icon={<CheckCircle2 size={16} />} tone="success" />
        <StatCard label="Rejected" value={rejected.length} hint="Requests declined" icon={<XCircle size={16} />} tone="danger" />
        <StatCard label="Total requests" value={rows.length} hint="All leave history" icon={<CalendarClock size={16} />} tone="brand" />
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Leave queue"
          description="Pending requests first come, first reviewed"
          icon={<CalendarOff size={17} />}
          actions={<Badge tone={pending.length ? 'warning' : 'neutral'} dot={pending.length > 0}>{pending.length} pending</Badge>}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.05] px-4 py-2.5">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map(option => {
              const selected = statusFilter === option.value;
              const count = option.value === 'ALL' ? rows.length : rows.filter(row => row.status === option.value).length;
              return (
                <button
                  key={option.value}
                  onClick={() => setStatusFilter(option.value)}
                  aria-pressed={selected}
                  className={`rounded-full px-3 py-1 text-[10px] font-semibold transition ${selected ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200/80 hover:text-slate-700'}`}
                >
                  {option.label} ({count})
                </button>
              );
            })}
          </div>
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search employee, shift, reason"
              aria-label="Search leave requests"
              className="field-shell h-9 w-full rounded-xl pl-8 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-400 sm:w-64"
            />
          </div>
        </div>

        {leaveQuery.isLoading ? (
          <div className="space-y-2.5 p-4">{[1, 2, 3, 4].map(index => <div key={index} className="skeleton h-20 rounded-xl" />)}</div>
        ) : visible.length ? (
          <div className="divide-y divide-slate-900/[0.05]">
            {visible.map(row => (
              <article key={row.id} className="grid gap-3 px-4 py-3.5 transition hover:bg-slate-50/60 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto] sm:items-center sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={row.employeeName} imageUrl={row.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="truncate text-[12.5px] font-semibold text-slate-900">{row.employeeName}</strong>
                      <Badge tone={leaveStatusTone(row.status)} dot={leaveStatusDot(row.status)}>{leaveStatusLabel[row.status]}</Badge>
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-slate-400">
                      <span className="font-mono text-[9.5px] text-slate-500">{row.employeeCode}</span> · {formatLeaveDate(row.workDate)}
                    </div>
                  </div>
                </div>

                <div className="min-w-0 text-[10.5px] text-slate-500">
                  <div className="flex items-center gap-1.5 font-medium text-slate-700">
                    <CalendarClock size={12} className="shrink-0 text-indigo-500" /> {row.shiftName}
                    <span className="text-slate-300">·</span>
                    <span className="tabular-nums">{row.shiftHours}</span>
                  </div>
                  <div className="mt-0.5 truncate">{row.premisesName}</div>
                  <div className="mt-0.5 truncate text-slate-500">{row.reason}</div>
                  {row.reviewRemarks && <div className="mt-0.5 truncate text-slate-400">Note: {row.reviewRemarks}</div>}
                  {row.reviewedByName && row.reviewedAt && <div className="mt-0.5 text-slate-400">Reviewed by {row.reviewedByName} · {fmtDateTime(row.reviewedAt)}</div>}
                </div>

                <div className="flex items-center gap-1.5 sm:justify-end">
                  {row.status === 'PENDING' ? (
                    <>
                      <button onClick={() => setReview({ leave: row, decision: 'APPROVED' })} className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[10px] font-semibold text-white shadow-sm transition hover:bg-emerald-700">
                        <CheckCircle2 size={12} /> Approve
                      </button>
                      <button onClick={() => setReview({ leave: row, decision: 'REJECTED' })} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[10px] font-semibold text-rose-600 transition hover:bg-rose-50">
                        <XCircle size={12} /> Reject
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400"><UserRound size={11} /> {leaveStatusLabel[row.status]}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="p-4">
            <Empty
              icon={<CalendarOff size={21} />}
              title={statusFilter === 'PENDING' ? 'No pending leave requests' : term || statusFilter !== 'ALL' ? 'No matching leave requests' : 'No leave requests yet'}
              detail={statusFilter === 'PENDING' ? 'New employee requests will appear here for review.' : 'Try a different status filter or search term.'}
            />
          </div>
        )}
      </section>

      {review && (
        <ReviewLeaveDialog
          leave={review.leave}
          decision={review.decision}
          onClose={() => setReview(null)}
          onReviewed={async () => { await leaveQuery.refetch(); }}
        />
      )}
    </div>
  );
}
