import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, X, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import type { OvertimeAssignment } from '../../../app/types';

export function CancelOvertimeDialog({
  overtime,
  employeeName,
  onClose,
  onCancelled,
}: {
  overtime: OvertimeAssignment;
  employeeName: string;
  onClose: () => void;
  onCancelled?: () => Promise<void> | void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = reason.trim();
    if (value.length < 3) {
      toast.error('Enter a cancellation reason of at least 3 characters.');
      return;
    }
    setSaving(true);
    try {
      await api<OvertimeAssignment>(`/overtime/${overtime.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: value }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.overtime }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeOvertime }),
      ]);
      toast.success('Overtime cancelled.');
      await onCancelled?.();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not cancel overtime.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <form onSubmit={event => void submit(event)} role="dialog" aria-modal="true" aria-labelledby="cancel-overtime-title" className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-1 ring-inset ring-rose-200/60"><XCircle size={18} /></span>
            <div>
              <p className="eyebrow text-rose-500">Overtime · Cancel</p>
              <h3 id="cancel-overtime-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Cancel overtime</h3>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close cancel dialog" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">Cancel the scheduled overtime for <strong className="font-semibold text-slate-700">{employeeName}</strong>. This cannot be undone.</p>
        <label className="mt-4 grid gap-1.5 text-[10px] font-semibold text-slate-600">Reason
          <textarea
            value={reason}
            onChange={event => setReason(event.target.value)}
            required
            minLength={3}
            maxLength={240}
            rows={3}
            autoFocus
            placeholder="Why is this overtime being cancelled?"
            className="field-shell w-full resize-none rounded-xl px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
        </label>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Keep overtime</button>
          <button type="submit" disabled={saving || reason.trim().length < 3} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Cancelling…</> : 'Cancel overtime'}
          </button>
        </div>
      </form>
    </div>
  );
}
