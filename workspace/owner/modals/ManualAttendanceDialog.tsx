import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import type { Dashboard } from '../../../app/types';
import { formatMinutes, zonedIso } from '../../shared/overtime';

type AttendanceRow = Dashboard['attendance'][number];
type ManualStatus = 'PRESENT' | 'HALF_SHIFT' | 'ABSENT';

function localTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(new Date(value));
}

export function ManualAttendanceDialog({
  row,
  today,
  timeZone,
  onClose,
  onSaved,
}: {
  row: AttendanceRow;
  today: string;
  timeZone: string;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ManualStatus>(
    row.attendanceStatus === 'PRESENT' || row.attendanceStatus === 'HALF_SHIFT' || row.attendanceStatus === 'ABSENT'
      ? row.attendanceStatus
      : 'PRESENT',
  );
  const [arrivalTime, setArrivalTime] = useState(() => localTime(row.clockInAt ?? row.scheduledStart, timeZone));
  const [departureTime, setDepartureTime] = useState(() => localTime(row.clockOutAt ?? row.scheduledEnd, timeZone));
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = status === 'ABSENT'
      ? { assignmentId: row.assignmentId, status }
      : { assignmentId: row.assignmentId, status, arrivalTime, departureTime };

    if (status !== 'ABSENT') {
      const start = new Date(zonedIso(today, arrivalTime, timeZone));
      const end = new Date(zonedIso(today, departureTime, timeZone));
      if (end <= start) {
        toast.error('Departure must be after arrival.');
        return;
      }
      if (end > new Date()) {
        toast.error('Arrival and departure times cannot be in the future.');
        return;
      }
      const workedMinutes = Math.round((end.getTime() - start.getTime()) / 60_000);
      if (status === 'HALF_SHIFT' && workedMinutes > row.halfShiftThresholdMinutes) {
        toast.error(`Half-shift duration cannot exceed ${formatMinutes(row.halfShiftThresholdMinutes)}.`);
        return;
      }
    }

    setSaving(true);
    try {
      await api('/owner/attendance/manual', { method: 'POST', body: JSON.stringify(body) });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerAttendance(today) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'attendance'] }),
      ]);
      toast.success('Attendance marked manually.');
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not mark attendance.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[85] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <form onSubmit={event => void submit(event)} role="dialog" aria-modal="true" aria-labelledby="manual-attendance-title" className="animate-rise w-full rounded-t-[22px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[18px] sm:p-6">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow text-indigo-500">Today · {row.shiftName}</p>
            <h2 id="manual-attendance-title" className="mt-1 font-display text-lg font-extrabold tracking-tight text-slate-950">Mark attendance</h2>
            <p className="mt-1 truncate text-xs text-slate-500">{row.employeeName}</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40">
            <X size={17} />
          </button>
        </header>

        <div className="mt-5">
          <span className="mb-1.5 block text-[10px] font-semibold text-slate-600">Attendance status</span>
          <div role="group" aria-label="Attendance status" className="flex flex-wrap gap-1.5">
            {([
              { value: 'PRESENT', label: 'Present', selected: 'bg-emerald-600 text-white shadow-sm' },
              { value: 'HALF_SHIFT', label: 'Half shift', selected: 'bg-amber-500 text-white shadow-sm' },
              { value: 'ABSENT', label: 'Absent', selected: 'bg-rose-600 text-white shadow-sm' },
            ] as const).map(option => (
              <button
                key={option.value}
                type="button"
                aria-pressed={status === option.value}
                onClick={() => setStatus(option.value)}
                className={`rounded-full px-3.5 py-2 text-[11px] font-semibold transition ${
                  status === option.value ? option.selected : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {status !== 'ABSENT' ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
              Arrival
              <input type="time" required value={arrivalTime} onChange={event => setArrivalTime(event.target.value)} className="field-shell h-11 w-full rounded-xl px-3 text-sm text-slate-800 outline-none" />
            </label>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
              Departure
              <input type="time" required value={departureTime} onChange={event => setDepartureTime(event.target.value)} className="field-shell h-11 w-full rounded-xl px-3 text-sm text-slate-800 outline-none" />
            </label>
            {status === 'HALF_SHIFT' && (
              <p className="col-span-2 text-[10px] text-slate-500">
                Duration must not exceed the half-shift threshold of {formatMinutes(row.halfShiftThresholdMinutes)}.
              </p>
            )}
          </div>
        ) : (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-500">Absent attendance does not include arrival or departure times.</p>
        )}

        <p className="mt-3 text-[10px] leading-4 text-slate-400">Leave is recorded only from an approved leave request. Holidays and off days are processed automatically.</p>
        <footer className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary h-11 px-5 text-sm">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : 'Save attendance'}
          </button>
        </footer>
      </form>
    </div>
  );
}
