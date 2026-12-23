import { useMemo, useState, type FormEvent } from 'react';
import { Banknote, History, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api, createUuid } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { money } from '../../shared/format';

type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'UPI' | 'OTHER';

export type OwnerLedgerRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  avatarUrl: string | null;
  employeeCode: string;
  entryType: string;
  sourceType: string;
  amountInr: number;
  earningDate: string;
  description: string | null;
  metadata: { paymentMethod?: PaymentMethod; [key: string]: unknown } | null;
  createdAt: string;
  runningBalanceInr?: number;
};

const methodLabels: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank transfer',
  UPI: 'UPI',
  OTHER: 'Other',
};

export function PaySalaryDialog({
  employeeId,
  employeeName,
  employeeCode,
  month,
  monthLabel,
  today,
  rows,
  onClose,
  onSaved,
}: {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  month: string;
  monthLabel: string;
  today: string;
  rows: OwnerLedgerRow[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const employee = useMemo(() => {
    const employeeRows = rows.filter(row => row.employeeId === employeeId);
    let earnedInr = 0;
    let paidInr = 0;
    let balanceInr = 0;
    for (const row of employeeRows) {
      balanceInr += row.amountInr;
      if (!row.earningDate.startsWith(month)) continue;
      if (row.sourceType === 'PAYMENT') paidInr += -row.amountInr;
      else earnedInr += row.amountInr;
    }
    return {
      id: employeeId,
      name: employeeRows[0]?.employeeName ?? employeeName,
      code: employeeRows[0]?.employeeCode ?? employeeCode,
      earnedInr,
      paidInr,
      dueInr: earnedInr - paidInr,
      balanceInr,
    };
  }, [rows, employeeId, employeeName, employeeCode, month]);

  const maxAmount = employee ? Math.max(0, Math.min(employee.dueInr, employee.balanceInr)) : 0;

  const monthPayments = useMemo(
    () => rows
      .filter(row => row.employeeId === employeeId && row.earningDate.startsWith(month) && row.sourceType === 'PAYMENT')
      .sort((a, b) => b.earningDate.localeCompare(a.earningDate) || b.createdAt.localeCompare(a.createdAt)),
    [rows, employeeId, month],
  );

  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${String(lastDay).padStart(2, '0')}`;
  const defaultPaymentDate = month === today.slice(0, 7) ? today : monthEnd;

  const dateLabel = (value: string) =>
    new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(`${value}T12:00:00`));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employee) return;
    const form = new FormData(event.currentTarget);
    const amountInr = Number(form.get('amountInr'));
    if (!Number.isSafeInteger(amountInr) || amountInr <= 0) {
      toast.error('Enter a valid payment amount.');
      return;
    }
    if (amountInr > maxAmount) {
      toast.error(`Payment cannot exceed the ${monthLabel} salary due.`);
      return;
    }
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
      toast.success('Salary payment recorded in the ledger.');
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not record the salary payment.');
    } finally {
      setBusy(false);
    }
  }

  const input = 'field-shell h-10 w-full rounded-xl px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400';

  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-salary-title"
        className="animate-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 p-4 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-lg sm:rounded-[18px] sm:p-5"
      >
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-emerald-700 ring-1 ring-inset ring-emerald-200/60">
              <Banknote size={18} />
            </span>
            <div>
              <h2 id="pay-salary-title" className="font-display text-lg font-extrabold tracking-tight text-slate-950">Pay salary</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {employee ? `${employee.name} · ${employee.code} · ` : ''}{monthLabel}
              </p>
            </div>
          </div>
          <button onClick={onClose} disabled={busy} aria-label="Close pay salary dialog" className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            <X size={17} />
          </button>
        </header>

        {employee ? (
          <>
            <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
              <div className="border-r border-slate-200/70 px-3 py-2">
                <span className="block text-[9px] font-medium uppercase tracking-wide text-slate-400">Earned</span>
                <strong className="mt-0.5 block text-sm font-bold tabular-nums text-slate-900">{money(employee.earnedInr)}</strong>
              </div>
              <div className="border-r border-slate-200/70 px-3 py-2">
                <span className="block text-[9px] font-medium uppercase tracking-wide text-slate-400">Paid</span>
                <strong className="mt-0.5 block text-sm font-bold tabular-nums text-slate-900">{money(employee.paidInr)}</strong>
              </div>
              <div className="px-3 py-2">
                <span className="block text-[9px] font-medium uppercase tracking-wide text-slate-400">Due</span>
                <strong className={`mt-0.5 block text-sm font-bold tabular-nums ${employee.dueInr < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {money(employee.dueInr)}
                </strong>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5">
              <span className="text-[10px] font-medium text-slate-500">Lifetime ledger balance</span>
              <strong className="text-[11px] font-bold tabular-nums text-slate-900">{money(employee.balanceInr)}</strong>
            </div>

            <section className="mt-3 rounded-xl border border-slate-200/80 bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-3 py-2">
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-600">
                  <History size={12} /> Previous payments in {monthLabel}
                </span>
                <span className="text-[9px] font-medium text-slate-400">{monthPayments.length} transaction{monthPayments.length === 1 ? '' : 's'}</span>
              </div>
              {monthPayments.length ? (
                <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto">
                  {monthPayments.map(payment => (
                    <div key={payment.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <strong className="block text-[11px] font-semibold text-slate-800">{dateLabel(payment.earningDate)}</strong>
                        <span className="mt-0.5 block truncate text-[9.5px] text-slate-400">
                          {payment.metadata?.paymentMethod ? methodLabels[payment.metadata.paymentMethod] : 'Payment'}
                          {payment.description ? ` · ${payment.description}` : ''}
                        </span>
                      </div>
                      <strong className="shrink-0 text-[11px] font-bold tabular-nums text-emerald-700">{money(-payment.amountInr)}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="px-3 py-3 text-[10px] text-slate-400">No salary payments recorded in {monthLabel}.</p>
              )}
            </section>

            <form key={employee.id} onSubmit={event => void submit(event)} className="mt-3 grid gap-3">
              <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
                Payment amount (₹)
                <input
                  name="amountInr"
                  type="number"
                  min="1"
                  max={Math.max(maxAmount, 1)}
                  step="1"
                  defaultValue={maxAmount > 0 ? maxAmount : ''}
                  disabled={maxAmount <= 0 || busy}
                  required
                  className={input}
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
                  Payment date
                  <input
                    name="paymentDate"
                    type="date"
                    min={monthStart}
                    max={monthEnd}
                    defaultValue={defaultPaymentDate}
                    disabled={busy}
                    required
                    className={input}
                  />
                </label>
                <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
                  Method
                  <select name="method" defaultValue="UPI" disabled={busy} className={input}>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank transfer</option>
                    <option value="CASH">Cash</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>
              </div>
              <label className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
                Note <span className="font-normal text-slate-400">Optional</span>
                <input name="note" maxLength={240} disabled={busy} placeholder="Reference or payment details" className={input} />
              </label>
              {maxAmount <= 0 && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-700 ring-1 ring-inset ring-amber-200/70">
                  There is no payable salary due for {employee.name} in {monthLabel}.
                </p>
              )}
              <p className="text-[10px] leading-4 text-slate-400">This records a ledger transaction; it does not transfer funds. The ledger entry is append-only.</p>
              <div className="mt-1 flex justify-end gap-2">
                <button type="button" onClick={onClose} disabled={busy} className="btn-ghost h-10 px-4 text-xs">Cancel</button>
                <button type="submit" disabled={busy || maxAmount <= 0} className="btn-primary h-10 px-4 text-xs">
                  {busy ? 'Recording…' : 'Record payment'}
                </button>
              </div>
            </form>
          </>
        ) : (
          <p className="mt-4 rounded-xl border border-slate-200/80 bg-white px-3 py-4 text-center text-[11px] text-slate-400">
            This employee has no ledger entries for {monthLabel}.
          </p>
        )}
      </section>
    </div>
  );
}
