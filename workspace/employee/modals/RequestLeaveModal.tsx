import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CalendarOff, Check, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Badge, Empty } from '../../shared/Components';
import { formatLeaveDate } from '../../shared/leave';
import type { UpcomingLeaveShift } from '../../../app/types';

export function RequestLeaveModal({
  organisationId,
  timeZone,
  onClose,
  onSaved,
}: {
  organisationId: string;
  timeZone: string;
  onClose: () => void;
  onSaved?: () => Promise<void> | void;
}) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const upcomingQuery = useQuery({
    queryKey: queryKeys.employeeLeaveUpcoming(organisationId, 14),
    queryFn: () => api<UpcomingLeaveShift[]>(`/employee/leave/upcoming-shifts?organisationId=${encodeURIComponent(organisationId)}&days=14`),
  });

  const shifts = upcomingQuery.data ?? [];
  const available = useMemo(() => shifts.filter(shift => !shift.alreadyRequested), [shifts]);

  useEffect(() => {
    if (upcomingQuery.error) {
      toast.error(upcomingQuery.error instanceof Error ? upcomingQuery.error.message : 'Could not load your upcoming shifts.');
    }
  }, [upcomingQuery.error]);

  const fmtTime = (value: string) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value));
  const reasonValid = reason.trim().length >= 2;
  const canSubmit = selected.size > 0 && reasonValid && !saving;

  function toggle(id: string) {
    setSelected(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected(current => (current.size === available.length ? new Set() : new Set(available.map(shift => shift.shiftAssignmentId))));
  }

  async function submit() {
    if (!canSubmit) return;
    setSaving(true);
    try {
      await api('/employee/leave', {
        method: 'POST',
        body: JSON.stringify({
          organisationId,
          shiftAssignmentIds: [...selected],
          reason: reason.trim(),
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeLeave }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeLeaveUpcoming(organisationId, 14) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerLeave }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
      ]);
      toast.success(selected.size === 1 ? 'Leave request submitted.' : `${selected.size} leave requests submitted.`);
      await onSaved?.();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit your leave request.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="request-leave-title" className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-lg sm:rounded-[18px] sm:p-5">
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-teal-50 to-teal-100/80 text-teal-700 ring-1 ring-inset ring-teal-200/60"><CalendarOff size={18} /></span>
            <div>
              <h2 id="request-leave-title" className="font-display text-lg font-extrabold tracking-tight text-slate-950">Request leave</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">Pick the upcoming shifts you need off.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close leave dialog" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={17} /></button>
        </header>

        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Upcoming shifts · 14 days</span>
            {available.length > 0 && (
              <button type="button" onClick={toggleAll} className="text-[10px] font-semibold text-teal-700 hover:text-teal-900">
                {selected.size === available.length ? 'Clear all' : 'Select all'}
              </button>
            )}
          </div>

          {upcomingQuery.isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map(index => <div key={index} className="skeleton h-16 rounded-xl" />)}</div>
          ) : shifts.length ? (
            <div className="max-h-[46vh] space-y-2 overflow-y-auto pr-0.5">
              {shifts.map(shift => {
                const isSelected = selected.has(shift.shiftAssignmentId);
                const disabled = shift.alreadyRequested;
                return (
                  <button
                    key={shift.shiftAssignmentId}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggle(shift.shiftAssignmentId)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      disabled
                        ? 'cursor-not-allowed border-slate-200/70 bg-slate-50/70 opacity-70'
                        : isSelected
                          ? 'border-teal-300 bg-teal-50/70 shadow-[0_8px_18px_-18px_rgba(13,148,136,.6)]'
                          : 'border-slate-200/80 bg-white hover:border-teal-200 hover:bg-teal-50/30'
                    }`}
                  >
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${isSelected ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 bg-white text-transparent'}`}>
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <strong className="truncate text-[12px] font-semibold text-slate-900">{shift.shiftName}</strong>
                        {disabled && <Badge tone="neutral">Already requested</Badge>}
                      </span>
                      <span className="mt-0.5 block truncate text-[10.5px] text-slate-400">
                        {formatLeaveDate(shift.workDate)} · {shift.premisesName}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-[10.5px] font-medium tabular-nums text-slate-500">{fmtTime(shift.scheduledStart)} – {fmtTime(shift.scheduledEnd)}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <Empty icon={<CalendarOff size={21} />} title="No upcoming shifts" detail="Leave can be requested once shifts are assigned to you." />
          )}

          <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
            Reason
            <textarea
              value={reason}
              onChange={event => setReason(event.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Tell your owner why you need this leave."
              className="field-shell w-full resize-none rounded-xl px-3 py-2 text-xs text-slate-800 outline-none placeholder:text-slate-400"
            />
            <span className="flex justify-between text-[9px] font-normal text-slate-400">
              <span>At least 2 characters.</span>
              <span>{reason.trim().length}/1000</span>
            </span>
          </label>

          <div className="flex items-start gap-2 rounded-xl border border-amber-200/70 bg-amber-50 px-3 py-2.5 text-[10.5px] leading-5 text-amber-800">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>Approved leave marks the shift as leave and posts the configured leave pay to your ledger once the shift ends.</span>
          </div>

          <div className="mt-1 flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-10 px-4 text-xs">Cancel</button>
            <button type="button" onClick={() => void submit()} disabled={!canSubmit} className="btn-primary h-10 px-4 text-xs">
              {saving ? <><Loader2 size={14} className="animate-spin" /> Submitting…</> : selected.size ? `Request ${selected.size} ${selected.size === 1 ? 'day' : 'days'}` : 'Request leave'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
