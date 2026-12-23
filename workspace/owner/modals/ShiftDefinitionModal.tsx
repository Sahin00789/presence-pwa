import { useEffect, useState, type FormEvent } from 'react';
import { Clock3, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';

function shiftDurationMinutes(start: string, end: string) {
  if (!start || !end) return 0;
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  return Math.max(0, toMinutes(end) - toMinutes(start));
}

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

type EditableShift = {
  id: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  halfShiftThresholdMinutes: number;
};

export function ShiftDefinitionModal({ dayName, shift = null, onClose, onSaved }: { dayName: string; shift?: EditableShift | null; onClose: () => void; onSaved: () => Promise<void> | void }) {
  const editing = Boolean(shift);
  const [saving, setSaving] = useState(false);
  const [startTime, setStartTime] = useState(shift?.startTime.slice(0, 5) ?? '');
  const [endTime, setEndTime] = useState(shift?.endTime.slice(0, 5) ?? '');
  const [halfShiftMinutes, setHalfShiftMinutes] = useState(String(shift?.halfShiftThresholdMinutes ?? 240));
  const [halfShiftTouched, setHalfShiftTouched] = useState(editing);
  const field = 'field-shell h-10 w-full rounded-lg px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400';

  const fullShiftMinutes = shiftDurationMinutes(startTime, endTime);
  const timeRangeInvalid = Boolean(startTime && endTime) && fullShiftMinutes <= 0;
  const halfShiftValue = Number(halfShiftMinutes) || 0;
  const halfShiftPercent = fullShiftMinutes > 0 ? Math.round((halfShiftValue / fullShiftMinutes) * 100) : 0;

  useEffect(() => {
    if (fullShiftMinutes > 0 && !halfShiftTouched) {
      setHalfShiftMinutes(String(Math.floor(fullShiftMinutes / 2)));
    }
  }, [fullShiftMinutes, halfShiftTouched]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (timeRangeInvalid) {
      toast.error('End time must be after start time. Shifts must start and end on the same day.');
      return;
    }
    const threshold = halfShiftTouched ? Number(halfShiftMinutes) : Math.floor(fullShiftMinutes / 2);
    if (fullShiftMinutes > 0 && threshold > fullShiftMinutes) {
      toast.error('Half shift minutes cannot exceed the full shift duration.');
      return;
    }
    setSaving(true);
    try {
      await api(editing ? `/shifts/${shift!.id}` : '/shifts', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify({
          shiftName: form.get('shiftName'),
          dayName,
          startTime,
          endTime,
          halfShiftThresholdMinutes: threshold,
        }),
      });
      toast.success(editing ? `${dayName} shift updated.` : `${dayName} shift created.`);
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : editing ? 'Could not update shift.' : 'Could not create shift.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="shift-definition-title"
        className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-lg sm:rounded-[18px] sm:p-5"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-200/60 sm:grid">
              <Clock3 size={19} />
            </span>
            <div>
              <h2 id="shift-definition-title" className="font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">
                {editing ? 'Edit' : 'Create'} {dayName} shift
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <form className="grid gap-3" onSubmit={event => void submit(event)}>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Shift name
            <input name="shiftName" defaultValue={shift?.shiftName} placeholder="Morning" minLength={2} maxLength={100} className={field} required autoFocus />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
              Start time
              <input type="time" value={startTime} onChange={event => setStartTime(event.target.value)} className={field} required />
            </label>
            <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
              End time
              <input type="time" value={endTime} onChange={event => setEndTime(event.target.value)} className={field} required />
            </label>
            <p className={`col-span-2 text-[10px] ${timeRangeInvalid ? 'font-medium text-rose-600' : 'text-slate-400'}`}>
              {timeRangeInvalid
                ? 'End time must be after start time. Shifts must start and end on the same day.'
                : 'Shifts must start and end on the same day.'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-900/[0.06] bg-slate-50/70 p-3">
            <p className="flex items-center gap-2 text-[11px] font-semibold text-slate-700">
              <Clock3 size={14} className="text-indigo-500" /> Attendance thresholds
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="grid gap-1 text-[10px] font-medium text-slate-500">
                Full shift
                <div className="flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800">
                  <span className={`font-semibold ${timeRangeInvalid ? 'text-rose-600' : ''}`}>
                    {timeRangeInvalid ? 'Invalid range' : fullShiftMinutes ? formatMinutes(fullShiftMinutes) : 'Set times'}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    {timeRangeInvalid ? 'Check times' : fullShiftMinutes ? `${fullShiftMinutes} min` : '—'}
                  </span>
                </div>
                <span className="text-[10px] font-medium text-slate-400">Calculated from start and end time</span>
              </div>
              <label className="grid content-start gap-1 text-[10px] font-medium text-slate-500">
                Half shift (min)
                <input
                  type="number"
                  min="0"
                  max={fullShiftMinutes || 1440}
                  value={halfShiftMinutes}
                  onChange={event => {
                    setHalfShiftTouched(true);
                    setHalfShiftMinutes(event.target.value);
                  }}
                  className={field}
                  required
                />
                <span className="text-[10px] font-medium text-slate-400">
                  <span className="font-semibold text-indigo-600">{fullShiftMinutes ? `${halfShiftPercent}%` : '—'}</span> of full shift
                </span>
              </label>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, halfShiftPercent))}%` }}
              />
            </div>
          </div>

          <div className="mt-1 flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] pt-4 sm:flex-row sm:justify-end">
            <button type="button" disabled={saving} onClick={onClose} className="btn-ghost h-10 px-4 text-sm disabled:opacity-50">
              Cancel
            </button>
            <button disabled={saving} className="btn-primary h-10 px-4 text-sm">
              <Sparkles size={14} />{saving ? (editing ? 'Saving…' : 'Creating…') : editing ? 'Save changes' : 'Create shift'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
