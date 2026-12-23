import { useState, type FormEvent } from 'react';
import { Banknote, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, createUuid } from '../../../api/client';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../api/queryClient';
import { money } from '../../shared/format';

type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'UPI' | 'OTHER';

export function EmployeePaymentDialog({ employee, balanceInr, onClose, onSaved }: {
  employee: { id: string; fullName: string; employeeCode: string };
  balanceInr: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amountInr = Number(form.get('amountInr'));
    if (!Number.isSafeInteger(amountInr) || amountInr <= 0) { toast.error('Enter a valid payment amount.'); return; }
    setBusy(true);
    try {
      await api('/owner/earnings/payments', {
        method: 'POST',
        body: JSON.stringify({
          employeeId: employee.id,
          amountInr,
          paymentDate: form.get('paymentDate'),
          method: form.get('method') as PaymentMethod,
          note: form.get('note') || undefined,
          idempotencyKey: createUuid(),
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerEarnings }),
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
        queryClient.invalidateQueries({ queryKey: ['employee'] }),
      ]);
      toast.success('Payment recorded in the ledger.');
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not record payment.');
    } finally {
      setBusy(false);
    }
  }

  const input = 'field-shell h-10 w-full rounded-xl px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400';
  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="payment-dialog-title" className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-md sm:rounded-[18px] sm:p-5">
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-emerald-700 ring-1 ring-inset ring-emerald-200/60"><Banknote size={18} /></span>
            <div><h2 id="payment-dialog-title" className="font-display text-lg font-extrabold tracking-tight text-slate-950">Record payment</h2><p className="mt-0.5 text-[10px] text-slate-500">{employee.fullName} · {employee.employeeCode}</p></div>
          </div>
          <button onClick={onClose} disabled={busy} aria-label="Close payment dialog" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={17} /></button>
        </header>
        <div className="mb-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5"><span className="text-[11px] text-slate-500">Current ledger balance</span><strong className="text-sm tabular-nums text-slate-900">{money(balanceInr)}</strong></div>
        <form onSubmit={event => void submit(event)} className="grid gap-3">
          <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Payment amount (₹)<input name="amountInr" type="number" min="1" max={Math.max(balanceInr, 1)} step="1" defaultValue={balanceInr > 0 ? balanceInr : ''} required className={input} /></label>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Payment date<input name="paymentDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required className={input} /></label>
            <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Method<select name="method" className={input}><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CASH">Cash</option><option value="OTHER">Other</option></select></label>
          </div>
          <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">Note <span className="font-normal text-slate-400">Optional</span><input name="note" maxLength={240} placeholder="Reference or payment details" className={input} /></label>
          <p className="text-[10px] leading-4 text-slate-400">This records a payment entry; it does not transfer funds. The ledger entry is append-only.</p>
          <div className="mt-1 flex justify-end gap-2"><button type="button" onClick={onClose} disabled={busy} className="btn-ghost h-10 px-4 text-xs">Cancel</button><button type="submit" disabled={busy} className="btn-primary h-10 px-4 text-xs">{busy ? 'Recording…' : 'Record payment'}</button></div>
        </form>
      </section>
    </div>
  );
}
