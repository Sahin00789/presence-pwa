import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Clock3, Coins, Loader2, Power, Repeat, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Badge } from '../../shared/Components';
import type { AssignmentShift } from './ShiftAssignmentModal';

type ShiftSchedule = {
  id: string;
  premisesShiftId: string;
  presentPay: number;
  halfShiftPay: number;
  absentPay: number;
  leavePay: number;
  effectiveFrom: string;
  shiftName: string;
  dayName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
};

type PayRules = { presentPay: number; halfShiftPay: number; absentPay: number; leavePay: number };
type Draft = { enabled: boolean; pay: PayRules };

const EMPTY_PAY: PayRules = { presentPay: 0, halfShiftPay: 0, absentPay: 0, leavePay: 0 };
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

function shiftDurationLabel(start: string, end: string) {
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  const total = Math.max(0, toMinutes(end) - toMinutes(start));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}

export function EmployeeShiftAssignModal({
  employee,
  onClose,
  onSaved,
}: {
  employee: { id: string; fullName: string; employeeCode: string; holidayPay?: number; offDayPay?: number };
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const shiftsQuery = useQuery({
    queryKey: queryKeys.shifts,
    queryFn: () => api<AssignmentShift[]>('/shifts'),
  });
  const schedulesQuery = useQuery({
    queryKey: queryKeys.employeeShiftSchedules(employee.id),
    queryFn: () => api<ShiftSchedule[]>(`/employees/${employee.id}/shift-schedules`),
  });
  const shifts = (shiftsQuery.data ?? []).filter(shift => shift.isActive);
  const loading = shiftsQuery.isLoading || schedulesQuery.isLoading;
  const [saving, setSaving] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [initial, setInitial] = useState<Record<string, Draft>>({});
  const initialized = useRef(false);
  const [payTarget, setPayTarget] = useState<AssignmentShift | null>(null);
  const [pendingToggle, setPendingToggle] = useState<AssignmentShift | null>(null);
  const [toggling, setToggling] = useState(false);
  const [unworkOpen, setUnworkOpen] = useState(false);
  const [unwork, setUnwork] = useState<PayRules & { holidayPay: number; offDayPay: number }>({ presentPay: 0, halfShiftPay: 0, absentPay: 0, leavePay: 0, holidayPay: employee.holidayPay ?? 0, offDayPay: employee.offDayPay ?? 0 });

  useEffect(() => {
    if (!schedulesQuery.data || initialized.current) return;
    const next: Record<string, Draft> = {};
    for (const schedule of schedulesQuery.data) {
      next[schedule.premisesShiftId] = {
        enabled: true,
        pay: {
          presentPay: schedule.presentPay,
          halfShiftPay: schedule.halfShiftPay,
          absentPay: schedule.absentPay,
          leavePay: schedule.leavePay,
        },
      };
    }
    setDrafts(next);
    setInitial(next);
    initialized.current = true;
  }, [schedulesQuery.data]);

  useEffect(() => {
    const error = shiftsQuery.error ?? schedulesQuery.error;
    if (error) toast.error(error instanceof Error ? error.message : 'Could not load the weekly shift template.');
  }, [shiftsQuery.error, schedulesQuery.error]);

  const shiftsByDay = useMemo(() => {
    const map = new Map<string, AssignmentShift[]>();
    for (const day of WEEKDAYS) map.set(day, shifts.filter(shift => shift.dayName === day));
    return map;
  }, [shifts]);

  function toggledDrafts(shift: AssignmentShift) {
    const current = drafts[shift.id];
    if (current?.enabled) {
      const copy = { ...drafts };
      delete copy[shift.id];
      return copy;
    }
    return {
      ...drafts,
      [shift.id]: {
        enabled: true,
        pay: current?.pay ?? initial[shift.id]?.pay ?? { ...EMPTY_PAY },
      },
    };
  }

  function setPay(shift: AssignmentShift, pay: PayRules) {
    setDrafts(prev => ({
      ...prev,
      [shift.id]: { enabled: true, pay },
    }));
  }

  async function persist(nextDrafts: Record<string, Draft>) {
    const entries = shifts
      .filter(shift => nextDrafts[shift.id]?.enabled)
      .map(shift => ({
        premisesShiftId: shift.id,
        ...(nextDrafts[shift.id]?.pay ?? EMPTY_PAY),
      }));
    await api(`/employees/${employee.id}/shift-schedule`, {
      method: 'PUT',
      body: JSON.stringify({ entries }),
    });
    setDrafts(nextDrafts);
    setInitial(nextDrafts);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.employeeShiftSchedules(employee.id) }),
      queryClient.invalidateQueries({ queryKey: ['employee', employee.id] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
      queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
      queryClient.invalidateQueries({ queryKey: ['owner', 'attendance'] }),
      queryClient.invalidateQueries({ queryKey: ['employee'] }),
    ]);
  }

  async function confirmToggle() {
    if (!pendingToggle) return;
    const shift = pendingToggle;
    const enabling = !drafts[shift.id]?.enabled;
    setToggling(true);
    try {
      await persist(toggledDrafts(shift));
      toast.success(`${shift.shiftName} ${enabling ? 'enabled' : 'disabled'} for ${shift.dayName}.`);
      setPendingToggle(null);
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the weekly shift template.');
    } finally {
      setToggling(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      await persist(drafts);
      toast.success('Weekly shift template saved.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the weekly shift template.');
    } finally {
      setSaving(false);
    }
  }

  const hasChanges = useMemo(() => {
    for (const shift of shifts) {
      const before = initial[shift.id];
      const after = drafts[shift.id];
      if (!!before?.enabled !== !!after?.enabled) return true;
      if (after?.enabled && before?.enabled) {
        if (before.pay.presentPay !== after.pay.presentPay
          || before.pay.halfShiftPay !== after.pay.halfShiftPay
          || before.pay.absentPay !== after.pay.absentPay
          || before.pay.leavePay !== after.pay.leavePay) return true;
      }
    }
    return false;
  }, [drafts, initial, shifts]);

  const selectedCount = shifts.filter(shift => drafts[shift.id]?.enabled).length;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="assign-shifts-title" className="animate-rise max-h-[92dvh] w-full overflow-hidden rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-5xl sm:rounded-[18px]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/[0.06] bg-gradient-to-r from-indigo-50/50 to-transparent px-5 py-4 sm:px-7">
          <div>
            <p className="eyebrow text-indigo-500">Weekly shift template</p>
            <h2 id="assign-shifts-title" className="mt-1 font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">Repeat every week</h2>
            <p className="mt-1 text-xs text-slate-500">{employee.fullName} · <span className="font-mono text-[10px]">{employee.employeeCode}</span> · Saved assignments are created automatically</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>

        <div className="max-h-[calc(92dvh-150px)] overflow-y-auto p-4 sm:p-6">
          <div className="mb-4 rounded-xl border border-slate-900/[0.07] bg-gradient-to-b from-slate-50/90 to-slate-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800"><Repeat size={13} className="text-indigo-500" /> Recurring weekly template</p>
                <p className="mt-0.5 text-[10px] text-slate-400">Dates are created automatically from today forward. Past attendance and earnings stay unchanged.</p>
              </div>
              <Badge tone="brand">{selectedCount} shift{selectedCount === 1 ? '' : 's'} selected</Badge>
            </div>
          </div>

          <div className="mb-4 rounded-xl border border-slate-900/[0.07] bg-gradient-to-b from-slate-50/90 to-slate-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-slate-800">Unwork payments</p>
                <p className="mt-0.5 text-[10px] text-slate-400">Holiday pay and off day pay for this employee.</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="neutral">Holiday ₹{unwork.holidayPay}</Badge>
                <Badge tone="neutral">Off day ₹{unwork.offDayPay}</Badge>
                <button type="button" onClick={() => setUnworkOpen(true)} className="btn-ghost h-9 px-3 text-[11px]">Configure</button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 7 }).map((_, i) => <div key={i} className="skeleton h-40 rounded-2xl" />)}</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {WEEKDAYS.map(day => {
                const dayShifts = shiftsByDay.get(day) ?? [];
                const enabledCount = dayShifts.filter(shift => drafts[shift.id]?.enabled).length;
                return (
                  <article key={day} className="overflow-hidden rounded-2xl border border-slate-900/[0.06] bg-white">
                    <header className="flex items-center justify-between border-b border-slate-900/[0.05] bg-slate-50/70 px-3.5 py-2.5">
                      <div>
                        <strong className="block text-[12px] font-semibold text-slate-800">{day}</strong>
                        <span className="text-[10px] text-slate-400">Repeats weekly</span>
                      </div>
                      <Badge tone={enabledCount ? 'brand' : 'neutral'}>{enabledCount}/{dayShifts.length}</Badge>
                    </header>
                    <div className="space-y-2 p-2.5">
                      {dayShifts.length ? dayShifts.map(shift => {
                        const draft = drafts[shift.id];
                        const enabled = !!draft?.enabled;
                        return (
                          <div key={shift.id} className={`rounded-xl border p-3 transition ${enabled ? 'border-indigo-200/80 bg-white shadow-[0_10px_24px_-22px_rgba(79,70,229,.65)]' : 'border-slate-200/80 bg-slate-50/60'}`}>
                            <div className="flex items-start gap-2.5">
                              <button
                                type="button"
                                onClick={() => setPendingToggle(shift)}
                                aria-pressed={enabled}
                                aria-label={`${enabled ? 'Disable' : 'Enable'} ${shift.shiftName} on ${day}`}
                                title={`${enabled ? 'Disable' : 'Enable'} ${shift.shiftName}`}
                                className={`mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-md border transition ${enabled ? 'border-indigo-500 bg-indigo-500 text-white shadow-sm shadow-indigo-500/30' : 'border-slate-300 bg-white text-transparent hover:border-indigo-300 hover:bg-indigo-50/60'}`}
                              >
                                <Check size={13} strokeWidth={3} />
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <strong className="truncate text-[12px] font-semibold text-slate-800">{shift.shiftName}</strong>
                                  <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                                    {enabled ? 'Scheduled' : 'Off'}
                                  </span>
                                </div>
                                <span className="mt-1 flex items-center gap-1 text-[10px] tabular-nums text-slate-400">
                                  <Clock3 size={10} className="text-indigo-400" />
                                  {shift.startTime.slice(0, 5)} – {shift.endTime.slice(0, 5)}
                                  <span className="text-slate-300">·</span>
                                  {shiftDurationLabel(shift.startTime, shift.endTime)}
                                </span>
                              </div>
                            </div>
                            <div className="mt-2.5 pl-[32px]">
                              {enabled ? (
                                <div className="grid grid-cols-2 gap-1">
                                  <span className="flex items-center justify-between rounded-md bg-emerald-50/80 px-2 py-1 text-[9px] font-medium text-emerald-700"><span>Present</span><strong className="font-semibold">₹{draft.pay.presentPay}</strong></span>
                                  <span className="flex items-center justify-between rounded-md bg-amber-50/80 px-2 py-1 text-[9px] font-medium text-amber-700"><span>Half</span><strong className="font-semibold">₹{draft.pay.halfShiftPay}</strong></span>
                                  <span className="flex items-center justify-between rounded-md bg-rose-50/80 px-2 py-1 text-[9px] font-medium text-rose-700"><span>Absent</span><strong className="font-semibold">₹{draft.pay.absentPay}</strong></span>
                                  <span className="flex items-center justify-between rounded-md bg-sky-50/80 px-2 py-1 text-[9px] font-medium text-sky-700"><span>Leave</span><strong className="font-semibold">₹{draft.pay.leavePay}</strong></span>
                                </div>
                              ) : (
                                <p className="rounded-md border border-dashed border-slate-200 bg-white/60 px-2 py-1.5 text-[10px] text-slate-400">Not scheduled this week</p>
                              )}
                              <button
                                type="button"
                                onClick={() => setPayTarget(shift)}
                                className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200/70 bg-white text-[10px] font-semibold text-indigo-700 shadow-sm shadow-indigo-950/[0.03] transition hover:border-indigo-300 hover:bg-indigo-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
                              >
                                <Coins size={12} /> Pay rules
                              </button>
                            </div>
                          </div>
                        );
                      }) : <p className="px-1 py-4 text-center text-[11px] text-slate-400">No shifts defined for this day.</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <button type="button" onClick={onClose} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button type="button" onClick={() => void save()} disabled={saving || loading || !hasChanges} className="btn-primary h-11 px-5 text-sm">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : 'Save weekly template'}
          </button>
        </div>
      </section>

      {payTarget && (
        <PayRulesModal
          shiftName={payTarget.shiftName}
          contextLabel={payTarget.dayName}
          value={drafts[payTarget.id]?.pay ?? initial[payTarget.id]?.pay ?? { ...EMPTY_PAY }}
          onClose={() => setPayTarget(null)}
          onSave={pay => { setPay(payTarget, pay); setPayTarget(null); }}
        />
      )}
      {pendingToggle && (
        <ShiftToggleDialog
          shift={pendingToggle}
          enabled={!!drafts[pendingToggle.id]?.enabled}
          saving={toggling}
          onClose={() => { if (!toggling) setPendingToggle(null); }}
          onConfirm={() => void confirmToggle()}
        />
      )}
      {unworkOpen && (
        <UnworkPayModal
          value={{ holidayPay: unwork.holidayPay, offDayPay: unwork.offDayPay }}
          onClose={() => setUnworkOpen(false)}
          onSave={async (value) => {
            try {
              await api(`/employees/${employee.id}/unwork-pay`, { method: 'PATCH', body: JSON.stringify(value) });
              await queryClient.invalidateQueries({ queryKey: queryKeys.employees });
              setUnwork(prev => ({ ...prev, ...value }));
              toast.success('Unwork payments saved.');
              setUnworkOpen(false);
              onSaved();
            } catch (error) {
              toast.error(error instanceof Error ? error.message : 'Could not save unwork payments.');
            }
          }}
        />
      )}
    </div>
  );
}

function ShiftToggleDialog({ shift, enabled, saving, onClose, onConfirm }: { shift: AssignmentShift; enabled: boolean; saving: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <form
        onSubmit={e => { e.preventDefault(); if (!saving) onConfirm(); }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="toggle-shift-title"
        className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`grid h-10 w-10 place-items-center rounded-lg ring-1 ring-inset ${enabled ? 'bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-rose-200/60' : 'bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-emerald-600 ring-emerald-200/60'}`}>
              <Power size={18} />
            </span>
            <div>
              <p className={`eyebrow ${enabled ? 'text-rose-500' : 'text-emerald-600'}`}>Weekly template · {enabled ? 'Disable' : 'Enable'}</p>
              <h3 id="toggle-shift-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">{enabled ? 'Disable' : 'Enable'} this shift?</h3>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close confirmation" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"><X size={18} /></button>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          {enabled ? (
            <>Remove <strong className="font-semibold text-slate-700">{shift.shiftName}</strong> from {shift.dayName}&apos;s weekly template? Future auto-generated assignments for this shift will be deactivated. Past attendance and earnings stay unchanged.</>
          ) : (
            <>Add <strong className="font-semibold text-slate-700">{shift.shiftName}</strong> ({shift.startTime.slice(0, 5)} – {shift.endTime.slice(0, 5)}) to {shift.dayName}&apos;s weekly template? Upcoming dates will be scheduled automatically.</>
          )}
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className={enabled
              ? 'inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50'
              : 'btn-primary h-11 px-5 text-sm'}
          >
            {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : enabled ? 'Disable shift' : 'Enable shift'}
          </button>
        </div>
      </form>
    </div>
  );
}

function UnworkPayModal({ value, onClose, onSave }: { value: { holidayPay: number; offDayPay: number }; onClose: () => void; onSave: (value: { holidayPay: number; offDayPay: number }) => Promise<void> | void }) {
  const [saving, setSaving] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    try {
      await onSave({ holidayPay: Number(fd.get('holidayPay') || 0), offDayPay: Number(fd.get('offDayPay') || 0) });
    } finally {
      setSaving(false);
    }
  }
  const field = 'field-shell h-11 w-full rounded-xl pl-7 pr-3 text-sm text-slate-800 outline-none';
  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/40 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <form onSubmit={e => void submit(e)} role="dialog" aria-modal="true" aria-labelledby="unwork-pay-title" className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-indigo-500">Unwork payments</p>
            <h3 id="unwork-pay-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Configure unwork pay</h3>
            <p className="mt-1 text-xs text-slate-500">Set holiday pay and off day pay. Values default to 0.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {([['holidayPay', 'Holiday pay'], ['offDayPay', 'Off day pay']] as const).map(([name, label]) => (
            <label key={name} className="grid gap-1 text-[10px] font-medium text-slate-500">{label}
              <span className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">₹</span>
                <input name={name} type="number" min="0" step="1" defaultValue={value[name]} className={field} />
              </span>
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary h-11 px-5 text-sm">{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}

function PayRulesModal({ shiftName, contextLabel, value, onClose, onSave }: { shiftName: string; contextLabel: string; value: PayRules; onClose: () => void; onSave: (pay: PayRules) => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    onSave({
      presentPay: Number(fd.get('presentPay') || 0),
      halfShiftPay: Number(fd.get('halfShiftPay') || 0),
      absentPay: Number(fd.get('absentPay') || 0),
      leavePay: Number(fd.get('leavePay') || 0),
    });
  }
  const field = 'field-shell h-11 w-full rounded-xl pl-7 pr-3 text-sm text-slate-800 outline-none';
  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/40 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="pay-rules-title" className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-indigo-500">Pay rules</p>
            <h3 id="pay-rules-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">{shiftName}</h3>
            <p className="mt-1 text-xs text-slate-500">{contextLabel} · repeats weekly. Values default to 0.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {([
            ['presentPay', 'Present'],
            ['halfShiftPay', 'Half shift'],
            ['absentPay', 'Absent'],
            ['leavePay', 'Leave'],
          ] as const).map(([name, label]) => (
            <label key={name} className="grid gap-1 text-[10px] font-medium text-slate-500">
              {label}
              <span className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">₹</span>
                <input name={name} type="number" min="0" step="1" defaultValue={value[name]} className={field} />
              </span>
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button type="submit" className="btn-primary h-11 px-5 text-sm">Apply pay rules</button>
        </div>
      </form>
    </div>
  );
}
