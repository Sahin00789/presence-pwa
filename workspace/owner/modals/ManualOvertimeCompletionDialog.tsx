import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import type { OvertimeAssignment } from '../../../app/types';
import { zonedIso } from '../../shared/overtime';

function localDateTime(value: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

function toUtc(value: string, timeZone: string) {
  const [date, time] = value.split('T');
  return zonedIso(date, time, timeZone);
}

export function ManualOvertimeCompletionDialog({
  overtime,
  employeeName,
  timeZone,
  onClose,
  onSaved,
}: {
  overtime: OvertimeAssignment;
  employeeName: string;
  timeZone: string;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const queryClient = useQueryClient();
  const [actualStart, setActualStart] = useState(() => localDateTime(overtime.actualStart ?? overtime.scheduledStart, timeZone));
  const [actualEnd, setActualEnd] = useState(() => localDateTime(overtime.actualEnd ?? overtime.scheduledEnd, timeZone));
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const start = new Date(toUtc(actualStart, timeZone));
    const end = new Date(toUtc(actualEnd, timeZone));
    if (end <= start) {
      toast.error('Departure must be after arrival.');
      return;
    }
    if (start > new Date() || end > new Date()) {
      toast.error('Overtime arrival and departure times cannot be in the future.');
      return;
    }

    setSaving(true);
    try {
      await api(`/overtime/${overtime.id}/complete-manual`, {
        method: 'POST',
        body: JSON.stringify({ actualStart: start.toISOString(), actualEnd: end.toISOString() }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.overtime }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerAttendance(overtime.workDate) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeOvertime }),
      ]);
      toast.success('Overtime completed and pay posted.');
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not complete overtime.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[85] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <form onSubmit={event => void submit(event)} role="dialog" aria-modal="true" aria-labelledby="manual-overtime-title" className="animate-rise w-full rounded-t-[22px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[18px] sm:p-6">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow text-indigo-500">Today · Overtime</p>
            <h2 id="manual-overtime-title" className="mt-1 font-display text-lg font-extrabold tracking-tight text-slate-950">Complete overtime</h2>
            <p className="mt-1 truncate text-xs text-slate-500">{employeeName}</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40">
            <X size={17} />
          </button>
        </header>

        <div className="mt-5 grid gap-3">
          <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
            Arrival
            <input type="datetime-local" required value={actualStart} onChange={event => setActualStart(event.target.value)} className="field-shell h-11 w-full rounded-xl px-3 text-sm text-slate-800 outline-none" />
          </label>
          <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
            Departure
            <input type="datetime-local" required value={actualEnd} onChange={event => setActualEnd(event.target.value)} className="field-shell h-11 w-full rounded-xl px-3 text-sm text-slate-800 outline-none" />
          </label>
        </div>

        <footer className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary h-11 px-5 text-sm">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : 'Complete overtime'}
          </button>
        </footer>
      </form>
    </div>
  );
}
