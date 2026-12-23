import { useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Loader2, Timer, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { addDays, formatMinutes, localDate, zonedIso } from '../../shared/overtime';
import type { OvertimeAssignment } from '../../../app/types';
import type { EmployeeFormRecord } from './EmployeeFormDialog';

type ShiftAssignmentRow = {
  id: string;
  workDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
};

type ShiftScheduleRow = {
  effectiveFrom: string;
  dayName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
};

type HolidayRow = { date: string };

function overlaps(startA: string, endA: string, startB: number, endB: number) {
  const start = new Date(startA).getTime();
  const end = new Date(endA).getTime();
  return Number.isFinite(start) && Number.isFinite(end) && start < endB && end > startB;
}

function dateRange(from: string, to: string) {
  const dates: string[] = [];
  for (let current = from; current <= to; current = addDays(current, 1)) dates.push(current);
  return dates;
}

function weekday(date: string) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

export function BookOvertimeModal({
  employees,
  employee,
  timeZone,
  onClose,
  onSaved,
}: {
  employees: EmployeeFormRecord[];
  employee: EmployeeFormRecord;
  timeZone: string;
  onClose: () => void;
  onSaved?: () => Promise<void> | void;
}) {
  const queryClient = useQueryClient();
  const [employeeId, setEmployeeId] = useState(employee.id);
  const [workDate, setWorkDate] = useState(() => localDate(new Date(), timeZone));
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('21:00');
  const [pay, setPay] = useState('500');
  const [notes, setNotes] = useState('Overtime');
  const [saving, setSaving] = useState(false);

  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(workDate);
  const timeValid = /^\d{2}:\d{2}$/.test(startTime) && /^\d{2}:\d{2}$/.test(endTime);
  const nextDay = startTime && endTime ? endTime <= startTime : false;
  const endDate = dateValid && nextDay ? addDays(workDate, 1) : workDate;
  const scheduledStart = dateValid && timeValid ? zonedIso(workDate, startTime, timeZone) : '';
  const scheduledEnd = dateValid && timeValid ? zonedIso(endDate, endTime, timeZone) : '';
  const payAmount = Number(pay);

  const shiftFrom = addDays(workDate, 0);
  const shiftTo = addDays(workDate, nextDay ? 2 : 1);
  const overtimeFrom = addDays(workDate, -1);
  const overtimeTo = addDays(workDate, nextDay ? 1 : 0);

  const assignmentsQuery = useQuery({
    queryKey: queryKeys.employeeShiftAssignments(employeeId, shiftFrom, shiftTo),
    queryFn: () => api<ShiftAssignmentRow[]>(`/employees/${employeeId}/shift-assignments?from=${shiftFrom}&to=${shiftTo}`),
    enabled: Boolean(employeeId) && dateValid,
  });
  const overtimeQuery = useQuery({
    queryKey: [...queryKeys.overtime, 'overlap', employeeId, overtimeFrom, overtimeTo],
    queryFn: () => api<OvertimeAssignment[]>(`/overtime?from=${overtimeFrom}&to=${overtimeTo}&employeeId=${employeeId}`),
    enabled: Boolean(employeeId) && dateValid,
  });
  const shiftSchedulesQuery = useQuery({
    queryKey: [...queryKeys.employeeShiftSchedules(employeeId), 'overtime-check'],
    queryFn: () => api<ShiftScheduleRow[]>(`/employees/${employeeId}/shift-schedules`),
    enabled: Boolean(employeeId) && dateValid,
  });
  const holidaysQuery = useQuery({
    queryKey: [...queryKeys.holidays, 'overtime-check', workDate, endDate],
    queryFn: () => api<HolidayRow[]>(`/holidays?from=${workDate}&to=${endDate}`),
    enabled: Boolean(employeeId) && dateValid,
  });

  const formatTime = (value: string) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(value));

  const overlapWarning = useMemo(() => {
    if (!dateValid || !timeValid) return null;
    if (assignmentsQuery.isPending || overtimeQuery.isPending || shiftSchedulesQuery.isPending || holidaysQuery.isPending) {
      return 'Checking assigned shift and overtime conflicts…';
    }
    if (assignmentsQuery.isError || overtimeQuery.isError || shiftSchedulesQuery.isError || holidaysQuery.isError) {
      return 'Could not verify the employee schedule. Retry before booking overtime.';
    }
    const start = new Date(scheduledStart).getTime();
    const end = new Date(scheduledEnd).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    if (end <= start) return 'End time must be after the start time.';
    const shift = assignmentsQuery.data?.find(row => row.status === 'ACTIVE' && overlaps(row.scheduledStart, row.scheduledEnd, start, end));
    if (shift) return `This window overlaps an assigned shift (${formatTime(shift.scheduledStart)} – ${formatTime(shift.scheduledEnd)}).`;
    const holidayDates = new Set((holidaysQuery.data ?? []).map(row => row.date));
    for (const date of dateRange(workDate, endDate)) {
      if (holidayDates.has(date)) continue;
      const activeShift = shiftSchedulesQuery.data?.find(schedule => {
        if (!schedule.isActive || schedule.effectiveFrom > date || schedule.dayName !== weekday(date)) return false;
        const shiftStart = zonedIso(date, schedule.startTime.slice(0, 5), timeZone);
        const shiftEnd = zonedIso(date, schedule.endTime.slice(0, 5), timeZone);
        return overlaps(shiftStart, shiftEnd, start, end);
      });
      if (activeShift) return `This window overlaps an assigned ${activeShift.dayName} shift (${activeShift.startTime.slice(0, 5)} – ${activeShift.endTime.slice(0, 5)}).`;
    }
    const other = overtimeQuery.data?.find(row => row.status !== 'CANCELLED' && overlaps(row.scheduledStart, row.scheduledEnd, start, end));
    if (other) return 'This window overlaps an existing overtime assignment.';
    return null;
  }, [
    dateValid,
    timeValid,
    scheduledStart,
    scheduledEnd,
    workDate,
    endDate,
    timeZone,
    assignmentsQuery.data,
    assignmentsQuery.isPending,
    assignmentsQuery.isError,
    overtimeQuery.data,
    overtimeQuery.isPending,
    overtimeQuery.isError,
    shiftSchedulesQuery.data,
    shiftSchedulesQuery.isPending,
    shiftSchedulesQuery.isError,
    holidaysQuery.data,
    holidaysQuery.isPending,
    holidaysQuery.isError,
  ]);

  const canSubmit = Boolean(employeeId)
    && dateValid
    && timeValid
    && Number.isSafeInteger(payAmount)
    && payAmount > 0
    && !overlapWarning;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    try {
      await api<OvertimeAssignment>('/overtime', {
        method: 'POST',
        body: JSON.stringify({
          employeeId,
          workDate,
          scheduledStart,
          scheduledEnd,
          overtimePay: payAmount,
          notes: notes.trim() || undefined,
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.overtime }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeOvertime }),
      ]);
      toast.success('Overtime booked.');
      await onSaved?.();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not book overtime.');
    } finally {
      setSaving(false);
    }
  }

  const input = 'field-shell h-10 w-full rounded-xl px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400';
  const selectedEmployee = employees.find(row => row.id === employeeId) ?? employee;
  const minutes = timeValid ? (() => {
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
    const span = endHour * 60 + endMinute - (startHour * 60 + startMinute);
    return span <= 0 ? span + 24 * 60 : span;
  })() : 0;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="book-overtime-title" className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-lg sm:rounded-[18px] sm:p-5">
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-amber-50 to-amber-100/80 text-amber-700 ring-1 ring-inset ring-amber-200/60"><Timer size={18} /></span>
            <div>
              <h2 id="book-overtime-title" className="font-display text-lg font-extrabold tracking-tight text-slate-950">Book overtime</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">{selectedEmployee.fullName} · {selectedEmployee.employeeCode}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close overtime dialog" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={17} /></button>
        </header>

        <form onSubmit={event => void submit(event)} className="grid gap-3">
          <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Employee
            <select name="employeeId" value={employeeId} onChange={event => setEmployeeId(event.target.value)} className={input}>
              {employees.map(row => <option key={row.id} value={row.id}>{row.fullName} · {row.employeeCode}</option>)}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Work date
              <input name="workDate" type="date" value={workDate} onChange={event => setWorkDate(event.target.value)} required className={input} />
            </label>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Start time
              <input name="startTime" type="time" value={startTime} onChange={event => setStartTime(event.target.value)} required className={input} />
            </label>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">End time
              <input name="endTime" type="time" value={endTime} onChange={event => setEndTime(event.target.value)} required className={input} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Agreed rate (₹)
              <input name="pay" type="number" min="1" step="1" max="100000000" value={pay} onChange={event => setPay(event.target.value)} required className={input} />
            </label>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Window
              <span className="flex h-10 items-center rounded-xl bg-slate-50 px-3 text-[11px] font-medium tabular-nums text-slate-600">{timeValid ? `${startTime} – ${endTime}${nextDay ? ' (+1 day)' : ''} · ${formatMinutes(minutes)}` : '—'}</span>
            </label>
          </div>

          <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Notes <span className="font-normal text-slate-400">Optional</span>
            <textarea name="notes" value={notes} onChange={event => setNotes(event.target.value)} maxLength={500} rows={2} placeholder="Reason or instruction for the overtime" className="field-shell w-full resize-none rounded-xl px-3 py-2 text-xs text-slate-800 outline-none placeholder:text-slate-400" />
          </label>

          {overlapWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200/70 bg-rose-50 px-3 py-2.5 text-[11px] leading-5 text-rose-700">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{overlapWarning}</span>
            </div>
          )}

          <p className="text-[10px] leading-4 text-slate-400">Overtime cannot overlap an assigned shift or another overtime assignment. Completing it posts the agreed rate to the ledger.</p>

          <div className="mt-1 flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-10 px-4 text-xs">Cancel</button>
            <button type="submit" disabled={saving || !canSubmit} className="btn-primary h-10 px-4 text-xs">
              {saving ? <><Loader2 size={14} className="animate-spin" /> Booking…</> : 'Book overtime'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
