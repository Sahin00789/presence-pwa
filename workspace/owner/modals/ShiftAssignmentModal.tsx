import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, CalendarRange, Coins, PencilLine, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';

export type AssignmentEmployee = { id: string; fullName: string; employeeCode: string; status?: string };
export type AssignmentShift = { id: string; shiftName: string; dayName: string; startTime: string; endTime: string; isActive: boolean };
export type EditableAssignment = {
  id: string;
  employeeId: string;
  premisesShiftId: string;
  workDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  presentPay: number;
  halfShiftPay: number;
  absentPay: number;
  leavePay: number;
};

function weekday(date: string) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

function todayInZone(timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const pick = (key: string) => parts.find(part => part.type === key)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

function timeInZone(value: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(value));
  const pick = (key: string) => parts.find(part => part.type === key)?.value ?? '';
  return `${pick('hour')}:${pick('minute')}`;
}

function zonedIso(date: string, time: string, timeZone: string) {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const desired = Date.UTC(year, month - 1, day, hour, minute);
  const guess = new Date(desired);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(guess);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const represented = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day), Number(values.hour), Number(values.minute));
  return new Date(desired - (represented - guess.getTime())).toISOString();
}

export function ShiftAssignmentModal({
  employees,
  shifts,
  timeZone,
  assignment = null,
  onClose,
  onSaved,
}: {
  employees: AssignmentEmployee[];
  shifts: AssignmentShift[];
  timeZone: string;
  assignment?: EditableAssignment | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = Boolean(assignment);
  const [date, setDate] = useState(() => assignment?.workDate ?? todayInZone(timeZone));
  const [employeeId, setEmployeeId] = useState(
    () => assignment?.employeeId ?? employees.find(employee => employee.status !== 'INACTIVE')?.id ?? '',
  );
  const [shiftId, setShiftId] = useState(() => assignment?.premisesShiftId ?? '');
  const [start, setStart] = useState(() => (assignment ? timeInZone(assignment.scheduledStart, timeZone) : ''));
  const [end, setEnd] = useState(() => (assignment ? timeInZone(assignment.scheduledEnd, timeZone) : ''));
  const [saving, setSaving] = useState(false);
  const weekdayName = date ? weekday(date) : '';
  const selectableEmployees = useMemo(
    () => employees.filter(employee => employee.status !== 'INACTIVE' || employee.id === assignment?.employeeId),
    [employees, assignment?.employeeId],
  );
  const availableShifts = useMemo(
    () =>
      shifts.filter(
        shift =>
          (shift.dayName === weekdayName || shift.id === assignment?.premisesShiftId) &&
          (shift.isActive || shift.id === assignment?.premisesShiftId),
      ),
    [shifts, weekdayName, assignment?.premisesShiftId],
  );
  const chosenShift = availableShifts.find(shift => shift.id === shiftId);
  const timeRangeInvalid = Boolean(start && end) && end <= start;

  function chooseShift(id: string) {
    setShiftId(id);
    const shift = availableShifts.find(item => item.id === id);
    if (shift) {
      setStart(shift.startTime.slice(0, 5));
      setEnd(shift.endTime.slice(0, 5));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chosenShift || !employeeId || !date) return;
    if (timeRangeInvalid) {
      toast.error('End time must be after start time. Shifts must start and end on the same day.');
      return;
    }
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await api(assignment ? `/shift-assignments/${assignment.id}` : '/shift-assignments', {
        method: assignment ? 'PATCH' : 'POST',
        body: JSON.stringify({
          employeeId,
          premisesShiftId: chosenShift.id,
          workDate: date,
          scheduledStart: zonedIso(date, start, timeZone),
          scheduledEnd: zonedIso(date, end, timeZone),
          presentPay: Number(form.get('presentPay')),
          halfShiftPay: Number(form.get('halfShiftPay')),
          absentPay: Number(form.get('absentPay')),
          leavePay: Number(form.get('leavePay')),
        }),
      });
      toast.success(editing ? 'Shift assignment updated.' : 'Shift assigned.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not ${editing ? 'update' : 'assign'} this shift.`);
    } finally {
      setSaving(false);
    }
  }

  const field = 'field-shell h-10 w-full rounded-lg px-3 text-sm text-slate-800 outline-none';
  const payField = 'field-shell h-10 w-full rounded-lg pl-7 pr-3 text-sm text-slate-800 outline-none';
  const selectedEmployee = selectableEmployees.find(employee => employee.id === employeeId);

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="assignment-title"
        className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-2xl sm:rounded-[18px] sm:p-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-200/60 sm:grid">
              {editing ? <PencilLine size={19} /> : <CalendarRange size={19} />}
            </span>
            <div>
              <h2 id="assignment-title" className="font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">
                {editing ? 'Edit assignment' : 'Assign a shift'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={event => void submit(event)} className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 sm:col-span-2">
            Employee
            <select required value={employeeId} onChange={event => setEmployeeId(event.target.value)} className={field}>
              <option value="">Select employee</option>
              {selectableEmployees.map(employee => (
                <option key={employee.id} value={employee.id}>
                  {employee.fullName} · {employee.employeeCode}
                  {employee.status === 'INACTIVE' ? ' (inactive)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Work date
            <input
              required
              type="date"
              value={date}
              onChange={event => {
                setDate(event.target.value);
                setShiftId('');
                setStart('');
                setEnd('');
              }}
              className={field}
            />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Shift
            <select required value={shiftId} onChange={event => chooseShift(event.target.value)} className={field}>
              <option value="">{availableShifts.length ? 'Select shift' : `No active shifts for ${weekdayName || 'this date'}`}</option>
              {availableShifts.map(shift => (
                <option key={shift.id} value={shift.id}>
                  {shift.shiftName} · {shift.startTime.slice(0, 5)}–{shift.endTime.slice(0, 5)}
                  {shift.isActive ? '' : ' (inactive)'}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Scheduled start
            <input required type="time" value={start} onChange={event => setStart(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Scheduled end
            <input required type="time" value={end} onChange={event => setEnd(event.target.value)} className={field} />
          </label>
          <p className={`text-[10px] sm:col-span-2 ${timeRangeInvalid ? 'font-medium text-rose-600' : 'text-slate-400'}`}>
            {timeRangeInvalid
              ? 'End time must be after start time. Shifts must start and end on the same day.'
              : 'Scheduled shifts must start and end on the same day.'}
          </p>

          <div className="rounded-xl border border-slate-900/[0.06] bg-slate-50/70 p-3 sm:col-span-2">
            <p className="flex items-center gap-2 text-[11px] font-semibold text-slate-700">
              <Coins size={14} className="text-amber-500" /> Assignment pay (INR)
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {[
                { label: 'Present', name: 'presentPay', value: assignment?.presentPay },
                { label: 'Half shift', name: 'halfShiftPay', value: assignment?.halfShiftPay },
                { label: 'Absent', name: 'absentPay', value: assignment?.absentPay },
                { label: 'Leave', name: 'leavePay', value: assignment?.leavePay },
              ].map(item => (
                <label key={item.name} className="relative grid gap-1 text-[10px] font-medium text-slate-500">
                  {item.label}
                  <span className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">₹</span>
                    <input required name={item.name} type="number" min="0" step="1" defaultValue={item.value ?? 0} className={payField} />
                  </span>
                </label>
              ))}
            </div>
          </div>

          {(selectedEmployee || chosenShift) && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-indigo-50/60 px-3.5 py-2.5 text-[11px] text-indigo-900 sm:col-span-2">
              <CalendarDays size={13} className="text-indigo-500" />
              <span className="font-semibold">{selectedEmployee?.fullName ?? 'Employee'}</span>
              <span className="text-indigo-300">·</span>
              <span>{chosenShift?.shiftName ?? 'Select a shift'}</span>
              {date && <span className="ml-auto font-medium text-indigo-600">{new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`))}</span>}
            </div>
          )}

          <div className="mt-1 flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="btn-ghost h-10 px-4 text-sm">
              Cancel
            </button>
            <button disabled={saving || !selectableEmployees.length || !chosenShift} className="btn-primary h-10 px-4 text-sm">
              {saving ? (editing ? 'Saving…' : 'Assigning…') : editing ? 'Save changes' : 'Assign shift'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
