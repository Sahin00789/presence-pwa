import {
  Banknote,
  CalendarCheck2,
  CircleDollarSign,
  Clock3,
  Coins,
  PartyPopper,
  Plane,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { Badge, Empty, MonthSelector, PageHeader, RefreshButton, SectionHeader } from '../../shared/Components';
import { money } from '../../shared/format';
import type { EmployeeSalary } from '../../../app/types';

export type SalaryEntryFilter = 'all' | 'earnings' | 'payments';

type LedgerVisual = {
  icon: LucideIcon;
  label: string;
  tile: string;
  text: string;
};

function ledgerVisual(sourceType: string, entryType: string): LedgerVisual {
  if (entryType.toUpperCase() === 'REVERSAL') {
    return {
      icon: RotateCcw,
      label: 'Reversal',
      tile: 'bg-gradient-to-br from-rose-50 to-rose-100/70 text-rose-600 ring-rose-200/70',
      text: 'text-rose-600',
    };
  }

  switch (sourceType.toUpperCase()) {
    case 'PAYMENT':
      return {
        icon: Banknote,
        label: 'Payment',
        tile: 'bg-gradient-to-br from-sky-50 to-sky-100/70 text-sky-600 ring-sky-200/70',
        text: 'text-sky-600',
      };
    case 'OVERTIME':
      return {
        icon: Clock3,
        label: 'Overtime',
        tile: 'bg-gradient-to-br from-violet-50 to-violet-100/70 text-violet-600 ring-violet-200/70',
        text: 'text-violet-600',
      };
    case 'LEAVE':
      return {
        icon: Plane,
        label: 'Leave',
        tile: 'bg-gradient-to-br from-cyan-50 to-cyan-100/70 text-cyan-600 ring-cyan-200/70',
        text: 'text-cyan-600',
      };
    case 'HOLIDAY':
      return {
        icon: PartyPopper,
        label: 'Holiday',
        tile: 'bg-gradient-to-br from-amber-50 to-amber-100/70 text-amber-600 ring-amber-200/70',
        text: 'text-amber-600',
      };
    case 'OFF_DAY':
      return {
        icon: Sun,
        label: 'Off-day',
        tile: 'bg-gradient-to-br from-orange-50 to-orange-100/70 text-orange-600 ring-orange-200/70',
        text: 'text-orange-600',
      };
    case 'ATTENDANCE':
      return {
        icon: CalendarCheck2,
        label: 'Attendance',
        tile: 'bg-gradient-to-br from-emerald-50 to-emerald-100/70 text-emerald-600 ring-emerald-200/70',
        text: 'text-emerald-600',
      };
    default:
      break;
  }

  switch (entryType.toUpperCase()) {
    case 'ADJUSTMENT':
      return {
        icon: SlidersHorizontal,
        label: 'Adjustment',
        tile: 'bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-600 ring-slate-200/70',
        text: 'text-slate-600',
      };
    case 'CREDIT':
      return {
        icon: Coins,
        label: 'Credit',
        tile: 'bg-gradient-to-br from-teal-50 to-teal-100/70 text-teal-600 ring-teal-200/70',
        text: 'text-teal-600',
      };
    default:
      return {
        icon: CircleDollarSign,
        label: entryType.replace(/_/g, ' '),
        tile: 'bg-gradient-to-br from-slate-50 to-slate-100/70 text-slate-500 ring-slate-200/70',
        text: 'text-slate-500',
      };
  }
}

function SalaryTotalsCard({
  title,
  context,
  summary,
  loading,
  featured = false,
}: {
  title: string;
  context: string;
  summary: { earnedInr: number; paidInr: number; dueInr: number };
  loading: boolean;
  featured?: boolean;
}) {
  const featuredText = featured ? 'text-white/50' : 'text-slate-400';
  return (
    <section className={featured
      ? 'relative overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_top_right,rgba(45,212,191,.14),transparent_42%),linear-gradient(145deg,#12413f,#092a2c)] p-4 text-white shadow-float sm:p-5'
      : 'surface-solid rounded-xl p-4 sm:p-5'}
    >
      <div className="relative flex items-center justify-between gap-2">
        <p className={featured ? 'eyebrow text-white/70' : 'text-[12px] font-bold text-slate-900'}>{title}</p>
        <span className={`text-[9px] ${featuredText}`}>{context}</span>
      </div>
      <div className={`relative mt-3 grid grid-cols-3 divide-x ${featured ? 'divide-white/10' : 'divide-slate-900/[0.08]'}`}>
        <div className="min-w-0 pr-3">
          <span className={`block text-[9px] font-bold uppercase tracking-wide ${featured ? 'text-white/45' : 'text-slate-400'}`}>Earned</span>
          <strong className={`mt-0.5 block truncate font-display text-[15px] font-extrabold tabular-nums sm:text-lg ${featured ? 'text-white' : 'text-slate-900'}`}>{loading ? '—' : money(summary.earnedInr)}</strong>
        </div>
        <div className="min-w-0 px-3">
          <span className={`block text-[9px] font-bold uppercase tracking-wide ${featured ? 'text-white/45' : 'text-slate-400'}`}>Paid</span>
          <strong className={`mt-0.5 block truncate font-display text-[15px] font-extrabold tabular-nums sm:text-lg ${featured ? 'text-white' : 'text-slate-900'}`}>{loading ? '—' : money(summary.paidInr)}</strong>
        </div>
        <div className="min-w-0 pl-3">
          <span className={`block text-[9px] font-bold uppercase tracking-wide ${featured ? 'text-white/45' : 'text-slate-400'}`}>Due</span>
          <strong className={`mt-0.5 block truncate font-display text-[15px] font-extrabold tabular-nums sm:text-lg ${summary.dueInr > 0 ? 'text-amber-500' : featured ? 'text-emerald-200' : 'text-emerald-700'}`}>{loading ? '—' : money(summary.dueInr)}</strong>
        </div>
      </div>
      <p className={`relative mt-3 border-t pt-2 text-[10px] leading-tight ${featured ? 'border-white/10 text-white/50' : 'border-slate-900/[0.08] text-slate-400'}`}>Earned excludes payments; due = earned - paid.</p>
    </section>
  );
}

export default function EmployeeSalaryScreen({
  month,
  maxMonth,
  startMonth,
  onMonthChange,
  salary,
  loading,
  filter,
  onFilterChange,
  isRefreshing = false,
  onRefresh,
}: {
  month: string;
  maxMonth: string;
  startMonth?: string;
  onMonthChange: (month: string) => void;
  salary?: EmployeeSalary;
  loading: boolean;
  filter: SalaryEntryFilter;
  onFilterChange: (filter: SalaryEntryFilter) => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}) {
  const summary = salary?.summary ?? { earnedInr: 0, paidInr: 0, dueInr: 0 };
  const overallSummary = salary?.overallSummary ?? { earnedInr: 0, paidInr: 0, dueInr: 0 };
  const entries = (salary?.entries ?? []).filter(entry => entry.amountInr !== 0);
  const visibleEntries = entries.filter(entry => filter === 'all' || (filter === 'payments') === (entry.sourceType === 'PAYMENT'));
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${month}-01T12:00:00Z`));
  const fmtDate = (value: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(`${value}T12:00:00Z`));

  return (
    <div className="space-y-2.5">
      <PageHeader
        title="Salary"
        headerActions={onRefresh ? <RefreshButton label="Refresh salary" isFetching={isRefreshing} onRefresh={onRefresh} /> : undefined}
      />
      <SalaryTotalsCard title="Overall totals" context="All-time ledger" summary={overallSummary} loading={loading} featured />

      <MonthSelector value={month} max={maxMonth} onChange={onMonthChange} label="Select salary month" start={startMonth} theme="employee" />

      <SalaryTotalsCard title={monthLabel} context="Monthly totals" summary={summary} loading={loading} />

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Earning ledger"
          description={loading ? 'Loading posted entries' : `Posted entries for ${monthLabel}`}
          icon={<Coins size={17} />}
          actions={<Badge tone="warning">{loading ? 'Loading' : `${entries.length} entries`}</Badge>}
        />
        <div className="flex items-center gap-1.5 border-b border-slate-900/[0.05] px-3 py-2" role="group" aria-label="Filter ledger entries">
          {(['all', 'earnings', 'payments'] as const).map(option => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => onFilterChange(option)}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold capitalize transition ${filter === option ? 'bg-teal-700 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}
            >
              {option}
            </button>
          ))}
        </div>
        {loading ? (
          <div className="space-y-2.5 p-4">{[1, 2, 3].map(index => <div key={index} className="skeleton h-14 rounded-2xl" />)}</div>
        ) : visibleEntries.length ? (
          <div className="divide-y divide-slate-900/[0.05]">
            {visibleEntries.map(row => {
              const visual = ledgerVisual(row.sourceType, row.entryType);
              const Icon = visual.icon;
              return (
                <div key={row.id} className="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50/70 sm:px-5">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,.6)] ring-1 ring-inset ${visual.tile}`}>
                    <Icon size={16} strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-semibold text-slate-900">
                      {row.description ?? visual.label}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-400">
                      <span className="tabular-nums">{fmtDate(row.earningDate)}</span>
                      <span className="h-0.5 w-0.5 rounded-full bg-slate-300" aria-hidden="true" />
                      <span className={`font-semibold ${visual.text}`}>{visual.label}</span>
                    </div>
                  </div>
                  <strong className={`shrink-0 text-sm font-bold tabular-nums ${row.amountInr < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {money(row.amountInr)}
                  </strong>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4">
            <Empty
              icon={<Coins size={21} />}
              title={entries.length === 0 ? 'No earnings posted' : `No ${filter === 'payments' ? 'payments' : 'earnings'} posted`}
              detail={entries.length === 0 ? `No salary entries were posted in ${monthLabel}.` : `No ${filter === 'payments' ? 'payment' : 'earning'} entries were posted in ${monthLabel}.`}
            />
          </div>
        )}
      </section>
    </div>
  );
}
