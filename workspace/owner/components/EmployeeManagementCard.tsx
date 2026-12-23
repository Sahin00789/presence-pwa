import { useState } from 'react';
import { Clock3, Mail, Pencil, Phone, ScanFace, Trash2 } from 'lucide-react';
import { Avatar, Badge } from '../../shared/Components';
import type { Dashboard } from '../../../app/types';
import { employeeGenderLabel } from '../../shared/format';
import type { EmployeeFormRecord } from '../modals/EmployeeFormDialog';
import { EmployeeContactDialog } from '../modals/EmployeeContactDialog';

function faceStatusLabel(status?: string | null) {
  if (status === 'ENROLLED') return 'Enrolled';
  if (status === 'PENDING') return 'Pending';
  if (status === 'RE_ENROLLMENT_REQUIRED') return 'Re-enroll';
  if (status === 'DISABLED') return 'Disabled';
  return 'Not enrolled';
}

function formatJoined(value: string | null) {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
}

export function EmployeeManagementCard({
  employee,
  todayShift,
  timeZone,
  onFace,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  employee: EmployeeFormRecord;
  todayShift: Dashboard['attendance'][number] | null;
  timeZone?: string;
  onFace?: (employee: EmployeeFormRecord) => void;
  onEdit?: (employee: EmployeeFormRecord) => void;
  onToggleStatus?: (employee: EmployeeFormRecord) => void;
  onDelete?: (employee: EmployeeFormRecord) => void;
}) {
  const [contact, setContact] = useState<{ type: 'phone' | 'email'; value: string } | null>(null);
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
          <div className="flex shrink-0 items-center gap-1">
            <Badge tone={activeEmployee ? 'success' : 'neutral'} dot>{activeEmployee ? 'Active' : 'Inactive'}</Badge>
            <button
              type="button"
              onClick={() => onDelete?.(employee)}
              aria-label={`Delete ${employee.fullName}`}
              title="Delete employee"
              className="grid h-7 w-7 place-items-center rounded-lg text-slate-300 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 size={14} />
            </button>
          </div>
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
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Face profile</p>
              <p className={`mt-1 flex items-center gap-1.5 truncate text-[11px] font-semibold ${employee.faceEnrollmentStatus === 'ENROLLED' ? 'text-emerald-700' : 'text-amber-700'}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {faceStatusLabel(employee.faceEnrollmentStatus)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Joined</p>
              <p className="mt-1 truncate text-[11px] font-semibold text-slate-700">{formatJoined(employee.joiningDate)}</p>
            </div>
            <div className="rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Gender</p>
              <p className="mt-1 truncate text-[11px] font-semibold text-slate-700">{employeeGenderLabel(employee.gender)}</p>
            </div>
            <div className="rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Weekly shifts</p>
              <p className="mt-1 truncate text-[11px] font-semibold text-slate-700">{employee.weeklyShiftCount ?? 0} assigned</p>
            </div>
          </div>
          {employee.phone && (
            <button type="button" onClick={() => setContact({ type: 'phone', value: employee.phone! })} className="flex w-full items-center gap-2 rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2 text-left transition hover:border-indigo-200 hover:bg-indigo-50/50">
              <Phone size={13} className="shrink-0 text-slate-400" />
              <span className="truncate text-[11px] text-slate-600" title={employee.phone}>{employee.phone}</span>
            </button>
          )}
          <button type="button" onClick={() => setContact({ type: 'email', value: employee.email })} className="flex w-full items-center gap-2 rounded-xl border border-slate-900/[0.05] bg-slate-50/70 px-3 py-2 text-left transition hover:border-indigo-200 hover:bg-indigo-50/50">
            <Mail size={13} className="shrink-0 text-slate-400" />
            <span className="truncate text-[11px] text-slate-600" title={employee.email}>{employee.email}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-1 flex-col justify-end border-t border-slate-900/[0.06] pt-3">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => onFace?.(employee)}
              disabled={employee.status !== 'ACTIVE'}
              title={employee.faceEnrollmentStatus === 'ENROLLED' ? 'Re-enroll face' : 'Enroll face'}
              className="inline-flex h-9 min-w-0 items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-indigo-50 to-violet-50 px-1.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100/80 transition hover:from-indigo-100 hover:to-violet-100 disabled:cursor-not-allowed disabled:from-slate-100 disabled:to-slate-100 disabled:text-slate-400 disabled:ring-slate-200"
            >
              <ScanFace size={13} className="shrink-0" />
              <span className="truncate">{employee.faceEnrollmentStatus === 'ENROLLED' ? 'Re-enroll' : 'Enroll'}</span>
            </button>
            <button onClick={() => onEdit?.(employee)} className="btn-ghost h-9 min-w-0 px-1.5 text-[10px]">
              <Pencil size={12} className="shrink-0" />
              <span className="truncate">Edit</span>
            </button>
            <button
              onClick={() => onToggleStatus?.(employee)}
              className={`inline-flex h-9 min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-semibold transition ${
                activeEmployee
                  ? 'bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-100'
                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-100'
              }`}
            >
              <span className="truncate">{activeEmployee ? 'Deactivate' : 'Activate'}</span>
            </button>
          </div>
        </div>
      </div>
      {contact && (
        <EmployeeContactDialog
          employeeName={employee.fullName}
          value={contact.value}
          type={contact.type}
          onClose={() => setContact(null)}
        />
      )}
    </article>
  );
}
