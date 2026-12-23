import type { LucideIcon } from 'lucide-react';

export type Metric = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone: string;
};

export function MetricStrip({ metrics }: { metrics: Metric[] }) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, tone }) => (
        <div key={label} className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/50 px-2.5 py-2 shadow-[0_1px_2px_rgba(19,23,46,.03)] sm:gap-2.5 sm:px-3">
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset ${tone}`}><Icon size={14} /></span>
          <span className="min-w-0"><span className="block truncate text-[9px] font-medium leading-3 text-slate-500">{label}</span><strong className="mt-0.5 block truncate font-display text-sm font-extrabold leading-4 tracking-tight text-slate-900">{value}</strong></span>
        </div>
      ))}
    </div>
  );
}
