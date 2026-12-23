import { useState, type FormEvent } from 'react';
import { UserRoundPlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { EMPLOYEE_GENDER_OPTIONS, type EmployeeGender } from '../../../app/types';

export type EmployeeFormRecord = {
  id: string;
  avatarUrl?: string | null;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  gender: EmployeeGender | null;
  designation: string | null;
  status: string;
  joiningDate: string | null;
  holidayPay?: number;
  offDayPay?: number;
  weeklyShiftCount?: number;
  monthlyOvertimeCompleted?: number;
  monthlyLeaves?: number;
  monthlyEarnedInr?: number;
  monthlyPaidInr?: number;
  monthlyDueInr?: number;
  faceEnrollmentStatus?: string | null;
  faceEnrolledAt?: string | null;
  faceLastVerifiedAt?: string | null;
};

export function EmployeeFormDialog({
  employee,
  onClose,
  onSaved,
}: {
  employee?: EmployeeFormRecord | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const input =
    'field-shell h-10 w-full rounded-lg px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const body = {
      employeeCode: form.get('employeeCode'),
      fullName: form.get('fullName'),
      email: form.get('email'),
      phone: form.get('phone') || '',
      address: form.get('address') || '',
      gender: String(form.get('gender') ?? '') || null,
      designation: form.get('designation') || '',
      joiningDate: form.get('joiningDate') || undefined,
    };
    try {
      if (employee) {
        await api(`/employees/${employee.id}`, { method: 'PATCH', body: JSON.stringify(body) });
        toast.success('Employee details updated.');
      } else {
        await api('/employees', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Employee added.');
      }
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save employee details.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-dialog-title"
        className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-xl sm:rounded-[18px] sm:p-5"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-200/60 sm:grid">
              <UserRoundPlus size={19} />
            </span>
            <div>
              <h2 id="employee-dialog-title" className="font-display text-xl font-extrabold tracking-[-0.03em] text-slate-950">
                {employee ? 'Edit employee' : 'Add employee'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <form className="grid gap-3 sm:grid-cols-2" onSubmit={event => void submit(event)}>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Employee code
            <input name="employeeCode" className={input} placeholder="EMP-001" defaultValue={employee?.employeeCode} required maxLength={40} />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Full name
            <input name="fullName" className={input} placeholder="Employee name" defaultValue={employee?.fullName} required minLength={2} maxLength={160} autoFocus />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 sm:col-span-2">
            Email address
            <input name="email" type="email" className={input} placeholder="name@company.com" defaultValue={employee?.email} required maxLength={320} />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Phone <span className="font-normal text-slate-400">Optional</span>
            <input name="phone" type="tel" className={input} placeholder="+91…" defaultValue={employee?.phone ?? ''} maxLength={32} />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Gender <span className="font-normal text-slate-400">Optional</span>
            <select name="gender" className={input} defaultValue={employee?.gender ?? ''}>
              <option value="">Not specified</option>
              {EMPLOYEE_GENDER_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 sm:col-span-2">
            Address <span className="font-normal text-slate-400">Optional</span>
            <textarea name="address" className={`${input} h-auto min-h-16 resize-y py-2`} placeholder="Street, city, state" defaultValue={employee?.address ?? ''} maxLength={500} rows={2} />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Designation <span className="font-normal text-slate-400">Optional</span>
            <input name="designation" className={input} placeholder="Team member" defaultValue={employee?.designation ?? ''} maxLength={100} />
          </label>
          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
            Joining date <span className="font-normal text-slate-400">Optional</span>
            <input name="joiningDate" type="date" className={input} defaultValue={employee?.joiningDate ?? ''} />
          </label>
          <div className="mt-2 flex flex-col-reverse gap-2 border-t border-slate-900/[0.06] pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
            <button type="button" disabled={busy} onClick={onClose} className="btn-ghost h-10 px-4 text-sm">
              Cancel
            </button>
            <button disabled={busy} className="btn-primary h-10 px-4 text-sm">
              {busy ? 'Saving…' : employee ? 'Save changes' : 'Add employee'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
