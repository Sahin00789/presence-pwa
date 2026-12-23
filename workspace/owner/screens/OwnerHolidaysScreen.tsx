import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Coins,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Badge, Empty, PageHeader, RefreshButton, SectionHeader, StatCard } from '../../shared/Components';
import { money } from '../../shared/format';
import type { Holiday } from '../../../app/types';

type View = 'all' | 'upcoming' | 'posted';
type HolidayState = 'posted' | 'upcoming' | 'past';

const field = 'field-shell h-10 w-full rounded-lg px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400';

function holidayState(holiday: Holiday, today: string): HolidayState {
  if (holiday.processedAt) return 'posted';
  return holiday.date >= today ? 'upcoming' : 'past';
}

const stateMeta: Record<HolidayState, { label: string; tone: 'success' | 'brand' | 'warning' }> = {
  posted: { label: 'Posted', tone: 'success' },
  upcoming: { label: 'Upcoming', tone: 'brand' },
  past: { label: 'Unposted', tone: 'warning' },
};

export function OwnerHolidaysScreen({ today, timeZone }: { today: string; timeZone: string }) {
  const queryClient = useQueryClient();
  const holidaysQuery = useQuery({
    queryKey: queryKeys.holidays,
    queryFn: () => api<Holiday[]>('/holidays'),
  });
  const rows = holidaysQuery.data ?? [];
  const loading = holidaysQuery.isLoading;
  const [view, setView] = useState<View>('all');
  const [search, setSearch] = useState('');
  const [formHoliday, setFormHoliday] = useState<Holiday | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Holiday | null>(null);

  useEffect(() => {
    if (holidaysQuery.error) {
      toast.error(holidaysQuery.error instanceof Error ? holidaysQuery.error.message : 'Could not load holidays.');
    }
  }, [holidaysQuery.error]);

  const term = search.trim().toLowerCase();
  const fmtDate = (value: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  const fmtMonth = (value: string) => new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  const fmtDay = (value: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  const fmtPosted = (value: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value));

  const upcomingCount = rows.filter(row => holidayState(row, today) === 'upcoming').length;
  const postedRows = rows.filter(row => holidayState(row, today) === 'posted');
  const pendingRows = rows.filter(row => holidayState(row, today) !== 'posted');
  const postedPay = postedRows.reduce((sum, row) => sum + row.creditedAmountInr, 0);

  const filtered = useMemo(() => {
    return rows.filter(row => {
      const state = holidayState(row, today);
      if (view === 'upcoming' && state !== 'upcoming' && state !== 'past') return false;
      if (view === 'posted' && state !== 'posted') return false;
      if (!term) return true;
      return `${row.name} ${row.date}`.toLowerCase().includes(term);
    });
  }, [rows, view, term, today]);

  async function refreshRelated() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.holidays }),
      queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
      queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
      queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['owner', 'attendance'] }),
    ]);
  }

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow="Setup · Holidays"
        title="Holidays & off-days"
        description="Declare holidays and block regular shifts. Use Ledger → Sync payroll to post holiday or off-day pay."
        headerActions={
          <RefreshButton label="Refresh holidays" isFetching={holidaysQuery.isFetching} onRefresh={() => void holidaysQuery.refetch()} />
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard label="Holidays" value={rows.length} hint="Configured for this workspace" icon={<CalendarDays size={16} />} tone="brand" />
        <StatCard label="Upcoming" value={upcomingCount} hint="Not yet posted" icon={<CalendarOff size={16} />} tone="info" />
        <StatCard label="Posted" value={postedRows.length} hint="Pay finalized" icon={<CheckCircle2 size={16} />} tone="success" />
        <StatCard label="Holiday pay" value={money(postedPay)} hint="Credited to employee ledgers" icon={<Wallet size={16} />} tone="warning" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex rounded-xl border border-slate-900/[0.07] bg-white p-1 shadow-[0_1px_2px_rgba(19,23,46,.04)]">
          {([
            { value: 'all', label: `All (${rows.length})` },
            { value: 'upcoming', label: `Pending (${pendingRows.length})` },
            { value: 'posted', label: `Posted (${postedRows.length})` },
          ] as const).map(({ value, label }) => {
            const selected = view === value;
            return (
              <button
                key={value}
                onClick={() => setView(value)}
                aria-pressed={selected}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[11px] font-semibold transition-all ${
                  selected ? 'bg-gradient-to-b from-[#6f67ff] to-[#5047e0] text-white shadow-[0_6px_14px_-8px_rgba(79,70,229,.65)]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search holiday"
            aria-label="Search holidays"
            className="field-shell h-10 w-full rounded-xl pl-8 pr-3 text-[11px] text-slate-700 outline-none placeholder:text-slate-400 sm:w-64"
          />
        </div>
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Holiday calendar"
          description="Regular shifts are blocked on configured holiday dates"
          icon={<CalendarDays size={17} />}
          actions={
            <>
              <Badge tone="brand">{filtered.length} dates</Badge>
              <button onClick={() => setFormHoliday('new')} className="btn-primary h-8 px-3 text-[10px]">
                <Plus size={14} /> New holiday
              </button>
            </>
          }
        />
        {loading ? (
          <div className="space-y-2.5 p-4">
            {[1, 2, 3, 4].map(index => <div key={index} className="skeleton h-[82px] rounded-xl" />)}
          </div>
        ) : filtered.length ? (
          <div className="divide-y divide-slate-900/[0.05]">
            {filtered.map(row => {
              const state = holidayState(row, today);
              const meta = stateMeta[state];
              const isPosted = state === 'posted';
              return (
                <article key={row.id} className="grid gap-3 px-4 py-3.5 transition hover:bg-slate-50/60 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-center sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center ring-1 ring-inset ${isPosted ? 'bg-gradient-to-br from-emerald-50 to-emerald-100/70 text-emerald-800 ring-emerald-200/70' : 'bg-gradient-to-br from-indigo-50 to-indigo-100/70 text-indigo-800 ring-indigo-200/70'}`}>
                      <span className={`block text-[8px] font-bold uppercase tracking-wide ${isPosted ? 'text-emerald-600' : 'text-indigo-500'}`}>{fmtMonth(row.date)}</span>
                      <span className="block text-sm font-extrabold leading-4">{fmtDay(row.date)}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="truncate text-[12.5px] font-semibold text-slate-900">{row.name}</strong>
                        <Badge tone={meta.tone} dot={state === 'upcoming'}>{meta.label}</Badge>
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-400">{fmtDate(row.date)}</div>
                    </div>
                  </div>
                  <div className="min-w-0 text-[10.5px] text-slate-500">
                    {isPosted ? (
                      <>
                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                          <CheckCircle2 size={12} className="shrink-0 text-emerald-500" />
                          {row.processedEmployeeCount} {row.processedEmployeeCount === 1 ? 'employee' : 'employees'} · <strong className="font-semibold text-emerald-700">{money(row.creditedAmountInr)}</strong>
                        </div>
                        {row.processedAt && <div className="mt-0.5 text-slate-400">Posted {fmtPosted(row.processedAt)}</div>}
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Coins size={12} className="shrink-0 text-amber-500" />
                        Pay not posted yet
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 sm:justify-end">
                    {!isPosted && (
                      <>
                        <button onClick={() => setFormHoliday(row)} aria-label={`Rename ${row.name}`} title="Rename holiday" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-900/[0.06] bg-white text-slate-400 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600">
                          <Pencil size={13} />
                        </button>
                        <button onClick={() => setDeleting(row)} aria-label={`Delete ${row.name}`} title="Delete holiday" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-900/[0.06] bg-white text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                    {isPosted && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                        Locked
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-4">
            <Empty
              icon={<CalendarOff size={21} />}
              title={term || view !== 'all' ? 'No matching holidays' : 'No holidays configured'}
              detail={term || view !== 'all' ? 'Try a different filter or search term.' : 'Declare a holiday to block regular shifts and post holiday pay.'}
            />
          </div>
        )}
      </section>

      {formHoliday && (
        <HolidayFormModal
          holiday={formHoliday === 'new' ? null : formHoliday}
          today={today}
          onClose={() => setFormHoliday(null)}
          onSaved={refreshRelated}
        />
      )}
      {deleting && (
        <DeleteHolidayDialog
          holiday={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={refreshRelated}
        />
      )}
    </div>
  );
}

function HolidayFormModal({
  holiday,
  today,
  onClose,
  onSaved,
}: {
  holiday: Holiday | null;
  today: string;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const [saving, setSaving] = useState(false);
  const editing = Boolean(holiday);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    setSaving(true);
    try {
      if (holiday) {
        await api(`/holidays/${holiday.id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
        toast.success('Holiday renamed.');
      } else {
        await api('/holidays', { method: 'POST', body: JSON.stringify({ date: form.get('date'), name }) });
        toast.success('Holiday added to the calendar.');
      }
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : editing ? 'Could not rename holiday.' : 'Could not create holiday.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      role="presentation"
      onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}
    >
      <section role="dialog" aria-modal="true" aria-labelledby="holiday-form-title" className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-lg sm:rounded-[18px] sm:p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-200/60 sm:grid">
              {editing ? <Pencil size={19} /> : <CalendarDays size={19} />}
            </span>
            <div>
              <p className="eyebrow text-indigo-500">Holiday · {editing ? 'Rename' : 'New'}</p>
              <h2 id="holiday-form-title" className="mt-1 font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">
                {editing ? 'Rename holiday' : 'Declare a holiday'}
              </h2>
            </div>
          </div>
          <button type="button" disabled={saving} onClick={onClose} aria-label="Close dialog" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40">
            <X size={18} />
          </button>
        </div>

        <form className="grid gap-3" onSubmit={event => void submit(event)}>
          {!editing && (
            <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
              Holiday date
              <input name="date" type="date" defaultValue={today} className={field} required autoFocus />
            </label>
          )}
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Holiday name
            <input name="name" defaultValue={holiday?.name} placeholder="Diwali" minLength={2} maxLength={120} className={field} required autoFocus={editing} />
          </label>
          {!editing && (
            <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-3 text-[10px] leading-4 text-amber-800">
              <p className="flex items-center gap-1.5 font-semibold"><Sparkles size={13} /> Declaring a holiday blocks regular shift assignments on this date.</p>
              <p className="mt-1 text-amber-700/80">Deactivate any scheduled shifts for this date before continuing.</p>
            </div>
          )}

          <div className="mt-1 flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] pt-4 sm:flex-row sm:justify-end">
            <button type="button" disabled={saving} onClick={onClose} className="btn-ghost h-10 px-4 text-sm disabled:opacity-50">Cancel</button>
            <button disabled={saving} className="btn-primary h-10 px-4 text-sm">
              {saving ? <Loader2 size={14} className="animate-spin" /> : editing ? <Pencil size={14} /> : <Sparkles size={14} />}
              {saving ? 'Saving…' : editing ? 'Save name' : 'Create holiday'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function DeleteHolidayDialog({
  holiday,
  onClose,
  onDeleted,
}: {
  holiday: Holiday;
  onClose: () => void;
  onDeleted: () => Promise<void> | void;
}) {
  const [saving, setSaving] = useState(false);
  const fmtDate = (value: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await api(`/holidays/${holiday.id}`, { method: 'DELETE' });
      toast.success('Holiday removed.');
      await onDeleted();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete holiday.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <form onSubmit={event => void submit(event)} role="dialog" aria-modal="true" aria-labelledby="delete-holiday-title" className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-1 ring-inset ring-rose-200/60"><Trash2 size={18} /></span>
            <div>
              <p className="eyebrow text-rose-500">Holiday · Delete</p>
              <h3 id="delete-holiday-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Delete holiday</h3>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close delete dialog" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Remove <strong className="font-semibold text-slate-700">{holiday.name}</strong> on {fmtDate(holiday.date)}? Regular shifts will no longer be blocked for this date.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Keep holiday</button>
          <button type="submit" disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Deleting…</> : 'Delete holiday'}
          </button>
        </div>
      </form>
    </div>
  );
}
