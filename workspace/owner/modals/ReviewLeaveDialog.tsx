import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, X, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { formatLeaveDate } from '../../shared/leave';
import type { LeaveRequest } from '../../../app/types';

export function ReviewLeaveDialog({
  leave,
  decision,
  onClose,
  onReviewed,
}: {
  leave: LeaveRequest;
  decision: 'APPROVED' | 'REJECTED';
  onClose: () => void;
  onReviewed?: () => Promise<void> | void;
}) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const approving = decision === 'APPROVED';

  async function submit() {
    setSaving(true);
    try {
      await api(`/owner/leave/${leave.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, note: note.trim() || undefined }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerLeave }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employeeLeave }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: ['owner', 'attendance'] }),
        queryClient.invalidateQueries({ queryKey: ['employee', 'dashboard'] }),
      ]);
      toast.success(approving ? 'Leave approved and attendance updated.' : 'Leave request rejected.');
      await onReviewed?.();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not ${approving ? 'approve' : 'reject'} the leave request.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="review-leave-title" className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`grid h-10 w-10 place-items-center rounded-lg ring-1 ring-inset ${approving ? 'bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-emerald-600 ring-emerald-200/60' : 'bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-rose-200/60'}`}>
              {approving ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            </span>
            <div>
              <p className={`eyebrow ${approving ? 'text-emerald-600' : 'text-rose-500'}`}>Leave · {approving ? 'Approve' : 'Reject'}</p>
              <h3 id="review-leave-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">{approving ? 'Approve leave' : 'Reject leave'}</h3>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close review dialog" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <strong className="truncate text-[12.5px] font-semibold text-slate-900">{leave.employeeName}</strong>
            <span className="shrink-0 font-mono text-[9.5px] text-slate-500">{leave.employeeCode}</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">{formatLeaveDate(leave.workDate)} · {leave.shiftName} · {leave.shiftHours}</p>
          <p className="mt-1.5 text-[11px] leading-5 text-slate-600">{leave.reason}</p>
        </div>

        <label className="mt-4 grid gap-1.5 text-[10px] font-semibold text-slate-600">
          Note to employee <span className="font-normal text-slate-400">Optional</span>
          <textarea
            value={note}
            onChange={event => setNote(event.target.value)}
            maxLength={1000}
            rows={3}
            placeholder={approving ? 'Any instructions for the approved leave.' : 'Explain why this leave is being rejected.'}
            className="field-shell w-full resize-none rounded-xl px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
        </label>

        <p className="mt-3 text-[10px] leading-4 text-slate-400">
          {approving
            ? 'Approval marks the shift as LEAVE and posts the configured leave pay to the ledger after the shift ends.'
            : 'Rejection leaves the shift and attendance unchanged.'}
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Cancel</button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${approving ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}
          >
            {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : approving ? 'Approve leave' : 'Reject leave'}
          </button>
        </div>
      </section>
    </div>
  );
}
