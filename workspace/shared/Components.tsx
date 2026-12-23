import { useEffect, useMemo, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Check, RefreshCw } from 'lucide-react';
import { initials } from './format';
import { useSecondaryScreenHeader } from './layouts/SecondaryScreenHeaderContext';

const MANUAL_REFRESH_DELAY_MS = 1000;

export function RefreshButton({ label, isFetching, onRefresh }: { label: string; isFetching: boolean; onRefresh: () => void }) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (isFetching && timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      setIsPending(false);
    }
  }, [isFetching]);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    },
    [],
  );

  function scheduleRefresh() {
    if (isFetching || isPending) return;
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    setIsPending(true);
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      setIsPending(false);
      onRefresh();
    }, MANUAL_REFRESH_DELAY_MS);
  }

  return (
    <button
      type="button"
      onClick={scheduleRefresh}
      aria-label={label}
      aria-busy={isFetching || isPending}
      title={`${label} (waits 1 second)`}
      disabled={isFetching || isPending}
      className={`btn-ghost h-9 w-9 shrink-0 disabled:cursor-wait disabled:opacity-80 ${
        isFetching
          ? 'animate-pulse-ring border-indigo-200 bg-gradient-to-br from-indigo-50 to-white text-indigo-600'
          : isPending
            ? 'border-slate-200 bg-slate-50 text-slate-400'
            : ''
      }`}
    >
      <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Month selector                                                      */
/* ------------------------------------------------------------------ */
export function MonthSelector({
  value,
  onChange,
  max,
  start,
  label = 'Select month',
  theme = 'brand',
  variant = 'card',
}: {
  value: string;
  onChange: (value: string) => void;
  max?: string;
  start?: string;
  label?: string;
  theme?: 'brand' | 'employee';
  variant?: 'card' | 'inline';
}) {
  const selectedRef = useRef<HTMLButtonElement | null>(null);
  const latestMonth = max ?? new Date().toISOString().slice(0, 7);
  const options = useMemo(() => {
    const [endYear, endMonth] = latestMonth.split('-').map(Number);
    const [startYear, startMonth] = (start ?? latestMonth).split('-').map(Number);
    const span = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
    const count = start && Number.isFinite(span) ? Math.max(1, Math.min(span, 120)) : 60;
    return Array.from({ length: count }, (_, index) => {
      const date = new Date(Date.UTC(endYear, endMonth - 1 - index, 1));
      const monthValue = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
      return {
        value: monthValue,
        label: new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
          .format(new Date(`${monthValue}-01T12:00:00Z`)),
      };
    }).reverse();
  }, [latestMonth, start]);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [value]);

  const selectedTone = theme === 'employee' ? 'bg-teal-700 text-white shadow-sm' : 'bg-indigo-600 text-white shadow-sm';
  const hoverTone = theme === 'employee' ? 'hover:bg-teal-50 hover:text-teal-800' : 'hover:bg-indigo-50 hover:text-indigo-700';
  const pills = (
    <div
      className={`scrollbar-hidden flex snap-x gap-1.5 overflow-x-auto overflow-y-hidden pb-1 ${variant === 'card' ? 'mt-2' : ''}`}
      role="listbox"
      aria-label={label}
    >
      {options.map(option => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={selected ? selectedRef : undefined}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={`flex shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
              selected ? selectedTone : `bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200/70 ${hoverTone}`
            }`}
          >
            <span>{option.label}</span>
            {selected && <Check size={12} />}
          </button>
        );
      })}
    </div>
  );

  if (variant === 'inline') return pills;

  return (
    <section aria-label={label} className="surface-solid rounded-2xl p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow block text-slate-400">Select month</span>
        <span className="text-[9px] font-medium text-slate-400">Oldest first</span>
      </div>
      {pills}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Form field                                                          */
/* ------------------------------------------------------------------ */
export function Field({
  label,
  name,
  className,
  hint,
  optional,
  ...props
}: {
  label: string;
  name: string;
  className: string;
  hint?: string;
  optional?: boolean;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
      <span className="flex items-baseline justify-between gap-2">
        {label}
        {optional && <span className="text-[10px] font-medium text-slate-400">Optional</span>}
      </span>
      <input className={className} name={name} {...props} />
      {hint && <span className="text-[10px] font-normal leading-4 text-slate-400">{hint}</span>}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Brand                                                               */
/* ------------------------------------------------------------------ */
export function Brand({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`flex items-center font-display tracking-[-0.035em] ${compact ? 'gap-2.5 text-lg' : 'gap-3 text-[22px]'}`}>
      <span
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-[11px] shadow-lg ${
          compact ? 'h-8 w-8' : 'h-10 w-10'
        } ${light ? 'shadow-black/20 ring-1 ring-white/15' : 'shadow-indigo-500/30'} ${imgError ? 'bg-gradient-to-br from-indigo-500 to-indigo-700' : ''}`}
      >
        {imgError ? (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[56%] w-[56%]">
            <circle cx="12" cy="10" r="4.25" stroke="white" strokeWidth="1.8" />
            <circle cx="12" cy="10" r="1.5" fill="white" />
            <path d="M6.5 19.25c0-2.9 2.46-4.75 5.5-4.75s5.5 1.85 5.5 4.75" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ) : (
          <img src="/icons/icon-192.png" alt="" className="h-full w-full object-cover" onError={() => setImgError(true)} />
        )}
      </span>
      <span className={`font-extrabold ${light ? 'text-white' : 'text-slate-950'}`}>
        presence
        <span className={light ? 'text-indigo-300/80' : 'text-indigo-400'}>.</span>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */
export function Empty({ icon, title, detail, action }: { icon: ReactNode; title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[170px] flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <span className="relative grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 via-indigo-100/70 to-white text-indigo-500 shadow-[0_10px_22px_-16px_rgba(79,70,229,.55)] ring-1 ring-inset ring-indigo-100">
        {icon}
      </span>
      <strong className="text-sm font-semibold text-slate-800">{title}</strong>
      <span className="max-w-xs text-xs leading-5 text-slate-400">{detail}</span>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar                                                              */
/* ------------------------------------------------------------------ */
const avatarTones = [
  'from-indigo-500 to-indigo-700 text-white',
  'from-sky-500 to-sky-700 text-white',
  'from-emerald-500 to-emerald-700 text-white',
  'from-amber-400 to-amber-600 text-white',
  'from-rose-500 to-rose-700 text-white',
  'from-slate-700 to-slate-900 text-white',
];

export function Avatar({ name, imageUrl, size = 'md', className = '' }: { name: string; imageUrl?: string | null; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const sizes = { sm: 'h-8 w-8 text-[10px] rounded-lg', md: 'h-10 w-10 text-xs rounded-xl', lg: 'h-12 w-12 text-sm rounded-xl' };
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) hash = (hash * 31 + name.charCodeAt(index)) % avatarTones.length;
  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br font-bold tracking-tight text-white shadow-[0_4px_10px_-6px_rgba(19,23,46,.45)] ring-1 ring-inset ring-white/20 ${avatarTones[hash]} ${sizes[size]} ${className}`}
    >
      {imageUrl ? <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /> : initials(name) || '—'}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Badge                                                               */
/* ------------------------------------------------------------------ */
type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const badgeTones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200/70',
  brand: 'bg-indigo-50 text-indigo-700 ring-indigo-200/70',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200/70',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200/70',
  info: 'bg-sky-50 text-sky-700 ring-sky-200/70',
};

export function Badge({ children, tone = 'neutral', dot = false }: { children: ReactNode; tone?: Tone; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,.55)] ring-1 ring-inset ${badgeTones[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-[2px] bg-current opacity-80" />}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Stat card                                                           */
/* ------------------------------------------------------------------ */
const statTones: Record<Tone, string> = {
  neutral: 'bg-gradient-to-br from-slate-50 to-slate-200/80 text-slate-600 ring-slate-200/80 shadow-slate-900/10',
  brand: 'bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-indigo-200/70 shadow-indigo-500/15',
  success: 'bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-emerald-600 ring-emerald-200/70 shadow-emerald-500/15',
  warning: 'bg-gradient-to-br from-amber-50 to-amber-100/80 text-amber-600 ring-amber-200/70 shadow-amber-500/15',
  danger: 'bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-rose-200/70 shadow-rose-500/15',
  info: 'bg-gradient-to-br from-sky-50 to-sky-100/80 text-sky-600 ring-sky-200/70 shadow-sky-500/15',
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
  trend,
  compact = false,
  mobileLabel,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  tone?: Tone;
  trend?: string;
  compact?: boolean;
  mobileLabel?: string;
}) {
  const iconTone = statTones[tone];
  return (
    <div title={hint} className={`flex min-w-0 items-center rounded-xl border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/70 shadow-[0_1px_2px_rgba(19,23,46,.035),0_10px_24px_-22px_rgba(36,40,96,.35)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200/70 hover:shadow-[0_1px_2px_rgba(19,23,46,.04),0_14px_28px_-20px_rgba(79,70,229,.32)] ${compact ? 'gap-1 px-1.5 py-1.5 sm:gap-2.5 sm:px-3 sm:py-2' : 'gap-2 px-2.5 py-2 sm:gap-2.5 sm:px-3'}`}>
      <span className={`grid shrink-0 place-items-center shadow-sm ring-1 ring-inset ${compact ? 'h-6 w-6 rounded-md [&>svg]:h-3 [&>svg]:w-3 sm:h-8 sm:w-8 sm:rounded-lg sm:[&>svg]:h-4 sm:[&>svg]:w-4' : 'h-8 w-8 rounded-lg'} ${iconTone}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate font-semibold leading-3 text-slate-500 ${compact ? 'text-[8px] sm:text-[9px]' : 'text-[9px]'}`}>
          {mobileLabel ? <><span className="sm:hidden">{mobileLabel}</span><span className="hidden sm:inline">{label}</span></> : label}
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
          <strong className={`truncate font-display font-extrabold leading-4 tracking-tight text-slate-900 ${compact ? 'text-[13px] sm:text-[15px]' : 'text-[15px]'}`}>{value}</strong>
          {trend && <span className="inline-flex shrink-0 items-center gap-0.5 text-[9px] font-bold text-emerald-600"><ArrowUpRight size={10} />{trend}</span>}
        </span>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page + section headers                                              */
/* ------------------------------------------------------------------ */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  headerActions,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  headerActions?: ReactNode;
  children?: ReactNode;
}) {
  const secondaryHeader = useSecondaryScreenHeader();

  if (secondaryHeader) {
    return (
      <>
        {secondaryHeader.actionsTarget && headerActions ? createPortal(headerActions, secondaryHeader.actionsTarget) : null}
        {actions && <div className="mb-3 flex flex-wrap items-center justify-end gap-2 animate-rise">{actions}</div>}
      </>
    );
  }

  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 animate-rise">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.045em] text-slate-950 sm:text-[30px]">{title}</h1>
        {children}
      </div>
      {(actions || headerActions) && <div className="flex shrink-0 flex-wrap items-center gap-2">{headerActions}{actions}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  icon,
  actions,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-900/[0.06] bg-gradient-to-r from-slate-50/60 to-white px-4 py-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-50 to-indigo-100/70 text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-200/60">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-[13px] font-bold tracking-tight text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 truncate text-[10px] leading-4 text-slate-400">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */
export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px]"
      style={{ width: size, height: size }}
    />
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} />;
}
