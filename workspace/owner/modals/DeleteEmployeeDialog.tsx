import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import type { EmployeeFormRecord } from './EmployeeFormDialog';

export function DeleteEmployeeDialog({
  employee,
  onClose,
  onDeleted,
}: {
  employee: EmployeeFormRecord;
  onClose: () => void;
  onDeleted: () => Promise<void> | void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const matchesName = confirmation.trim() === employee.fullName.trim();

  useEffect(() => {
    setConfirmation('');
  }, [employee.id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!matchesName) {
      toast.error('Type the employee name to confirm.');
      return;
    }
    setDeleting(true);
    try {
      await api(`/employees/${employee.id}`, { method: 'DELETE' });
      toast.success('Employee deleted.');
      await onDeleted();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete employee.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <form
        onSubmit={event => void submit(event)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-employee-title"
        className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-1 ring-inset ring-rose-200/60">
              <Trash2 size={18} />
            </span>
            <div>
              <p className="eyebrow text-rose-500">Workforce · Delete</p>
              <h3 id="delete-employee-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Delete employee</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            aria-label="Close delete dialog"
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-3 text-xs leading-5 text-slate-500">
          Permanently remove <strong className="font-semibold text-slate-700">{employee.fullName}</strong> ({employee.employeeCode})? This cannot be undone. Employees with payroll or attendance history cannot be deleted — deactivate them instead.
        </p>

        <label className="mt-4 block">
          <span className="text-[11px] font-semibold tracking-wide text-slate-600">
            Type <strong className="font-bold text-slate-800">{employee.fullName}</strong> to confirm
          </span>
          <input
            value={confirmation}
            onChange={event => setConfirmation(event.target.value)}
            disabled={deleting}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            placeholder="Type the full name"
            className={`field-shell mt-1.5 h-10 w-full rounded-lg px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 ${
              confirmation && !matchesName ? 'ring-1 ring-inset ring-rose-200' : ''
            }`}
          />
          <span className="mt-1.5 block text-[10px] text-slate-400">
            The name must match exactly to enable deletion.
          </span>
        </label>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={deleting} className="btn-ghost h-11 px-5 text-sm">
            Keep employee
          </button>
          <button
            type="submit"
            disabled={deleting || !matchesName}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? <><Loader2 size={15} className="animate-spin" /> Deleting…</> : 'Delete employee'}
          </button>
        </div>
      </form>
    </div>
  );
}
