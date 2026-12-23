import { CalendarDays, Clock3, Eye, Mail, Phone } from 'lucide-react';
import { Avatar, Badge } from '../../shared/Components';
import { employeeGenderLabel } from '../../shared/format';
import type { Dashboard } from '../../../app/types';
import type { EmployeeFormRecord } from '../modals/EmployeeFormDialog';

function whatsAppHref(phone: string) {
  const digits = phone.replace(/\D/g, '');
  const number = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${number}`;
}

function WhatsAppIcon({ size = 12 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.39 0 .02 5.37.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0 0 12.01 24h.01c6.62 0 12-5.37 12-12 0-3.2-1.25-6.21-3.5-8.52ZM12.02 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.65.95.97-3.56-.24-.37a9.86 9.86 0 0 1-1.52-5.23c0-5.46 4.45-9.9 9.92-9.9 2.64 0 5.12 1.03 6.98 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.46-4.45 9.9-9.95 9.9Zm5.45-7.43c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function EmployeeDirectoryCard({
  employee,
  todayShift,
  timeZone,
  onOpenLedger,
  onOpenAttendance,
}: {
  employee: EmployeeFormRecord;
  todayShift: Dashboard['attendance'][number] | null;
  timeZone?: string;
  onOpenLedger?: (employee: EmployeeFormRecord) => void;
  onOpenAttendance?: (employee: EmployeeFormRecord) => void;
}) {
  const formatTime = (value: string) =>
    new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', ...(timeZone ? { timeZone } : {}) }).format(new Date(value));
  const activeEmployee = employee.status === 'ACTIVE';
  const clockedIn = Boolean(todayShift?.clockInAt);
  const lateMinutes = Number(todayShift?.lateMinutes ?? 0);
  const isLate = clockedIn && lateMinutes > 0;
  const todayTone = !todayShift
    ? 'border-slate-900/[0.05] bg-slate-50/70 text-slate-500'
    : clockedIn
      ? isLate
        ? 'border-amber-200/70 bg-amber-50/80 text-amber-800'
        : 'border-emerald-200/70 bg-emerald-50/80 text-emerald-800'
      : 'border-sky-200/70 bg-sky-50/80 text-sky-700';
  const todayStatus = !todayShift
    ? 'No shift today'
    : todayShift.clockInAt
      ? isLate
        ? `Late ${lateMinutes}m`
        : `Arrived ${formatTime(todayShift.clockInAt)}`
      : 'Not arrived';
  const shiftWindow = todayShift
    ? `${formatTime(todayShift.scheduledStart)} – ${formatTime(todayShift.scheduledEnd)}`
    : 'Today';

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-900/[0.06] bg-white shadow-[0_1px_2px_rgba(19,23,46,.04),0_18px_40px_-34px_rgba(19,23,46,.4)] transition duration-300 hover:-translate-y-1 hover:border-indigo-200/70 hover:shadow-[0_24px_48px_-32px_rgba(79,70,229,.45)]">
      <div className={`h-1 w-full ${activeEmployee ? 'bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400' : 'bg-gradient-to-r from-slate-300 to-slate-200'}`} />
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-indigo-100/50 blur-2xl transition duration-300 group-hover:bg-indigo-200/60" />
      <div className="relative flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative shrink-0 rounded-full ring-2 ring-white shadow-md">
              <Avatar name={employee.fullName} imageUrl={employee.avatarUrl} size="lg" />
              <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${activeEmployee ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            </span>
            <div className="min-w-0">
              <strong className="block truncate text-[15px] font-bold tracking-[-0.02em] text-slate-950">{employee.fullName}</strong>
              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">{employee.designation || 'Team member'}</p>
            </div>
          </div>
          <Badge tone={activeEmployee ? 'success' : 'neutral'} dot>{activeEmployee ? 'Active' : 'Inactive'}</Badge>
        </div>

        <div className="mt-4 space-y-2">
          <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${todayTone}`}>
            <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold">
              <Clock3 size={12} className="shrink-0" />
              <span className="truncate">{shiftWindow}</span>
            </span>
            <span className="shrink-0 text-[10px] font-bold">{todayStatus}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Employee ID</p>
              <p className="mt-1 truncate font-mono text-[11px] font-semibold text-slate-700">{employee.employeeCode}</p>
            </div>
            <div className="rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Gender</p>
              <p className="mt-1 truncate text-[11px] font-semibold text-slate-700">{employeeGenderLabel(employee.gender)}</p>
            </div>
          </div>
          {employee.phone && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <Phone size={13} className="shrink-0 text-slate-400" />
                <span className="truncate text-[11px] text-slate-600" title={employee.phone}>{employee.phone}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={`tel:${employee.phone.replace(/[^\d+]/g, '')}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                  title={`Call ${employee.phone}`}
                  aria-label={`Call ${employee.phone}`}
                >
                  <Phone size={12} />
                </a>
                <a
                  href={whatsAppHref(employee.phone)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
                  title={`WhatsApp ${employee.phone}`}
                  aria-label={`WhatsApp ${employee.phone}`}
                >
                  <WhatsAppIcon size={13} />
                </a>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <Mail size={13} className="shrink-0 text-slate-400" />
              <span className="truncate text-[11px] text-slate-600" title={employee.email}>{employee.email}</span>
            </div>
            <a
              href={`mailto:${employee.email}`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              title={`Email ${employee.email}`}
              aria-label={`Email ${employee.email}`}
            >
              <Mail size={12} />
            </a>
          </div>
        </div>

        <div className="mt-4 grid flex-1 grid-cols-2 content-end gap-2 border-t border-slate-900/[0.06] pt-3">
          <button onClick={() => onOpenAttendance?.(employee)} className="btn-ghost h-9 w-full px-2 text-[10px] sm:text-[11px]">
            <CalendarDays size={13} /> Attendance history
          </button>
          <button onClick={() => onOpenLedger?.(employee)} className="btn-ghost h-9 w-full px-2 text-[10px] sm:text-[11px]">
            <Eye size={13} /> View ledger
          </button>
        </div>
      </div>
    </article>
  );
}
