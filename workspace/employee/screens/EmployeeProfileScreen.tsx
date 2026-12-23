import { useState } from 'react';
import { Building2, BriefcaseBusiness, CalendarDays, Camera, ChevronRight, Mail, MapPin, MonitorSmartphone, Pencil, Phone, ShieldCheck, UserRound } from 'lucide-react';
import type { EmployeeDashboard as EmployeeDashboardData } from '../../../app/types';
import { Avatar, Badge, PageHeader, RefreshButton, SectionHeader } from '../../shared/Components';
import { SecondaryScreenHeaderActions, useSecondaryScreenHeader } from '../../shared/layouts/SecondaryScreenHeaderContext';
import { employeeGenderLabel } from '../../shared/format';
import { CurrentDeviceSummary, LoggedDevicesModal } from '../../shared/screens/LoggedDevicesScreen';
import { EmployeeProfileDialog } from '../modals/EmployeeProfileDialog';

export default function EmployeeProfileScreen({
  data,
  imageUrl,
  onImageUpdated,
  isRefreshing,
  onRefresh,
}: {
  data: EmployeeDashboardData;
  imageUrl: string | null;
  onImageUpdated: (imageUrl: string | null) => void;
  isRefreshing: boolean;
  onRefresh: () => void;
}) {
  const secondaryHeader = useSecondaryScreenHeader();
  const refreshButton = <RefreshButton label="Refresh workspace" isFetching={isRefreshing} onRefresh={onRefresh} />;
  const [dialogMode, setDialogMode] = useState<'edit' | 'photo' | null>(null);
  const [devicesOpen, setDevicesOpen] = useState(false);

  return (
    <div className="space-y-3">
      <PageHeader title="My profile" description="Your employee, workplace, and organization contact details." />

      <section className="surface-solid overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-teal-50/80 to-white px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={data.employee.fullName} imageUrl={imageUrl} size="lg" className="!h-14 !w-14 !rounded-2xl !text-base" />
            <div className="min-w-0">
              <div className="truncate font-display text-lg font-extrabold text-slate-950">{data.employee.fullName}</div>
              <div className="mt-0.5 truncate text-[11px] text-slate-500">{data.employee.designation ?? 'Employee'}</div>
              <Badge tone="success" dot>Active employee</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setDialogMode('photo')} className="btn-ghost h-9 px-2.5 text-[10px]">
              <Camera size={13} /> Photo
            </button>
            <button type="button" onClick={() => setDialogMode('edit')} className="btn-primary h-9 px-2.5 text-[10px]">
              <Pencil size={13} /> Edit profile
            </button>
            {secondaryHeader ? <SecondaryScreenHeaderActions>{refreshButton}</SecondaryScreenHeaderActions> : refreshButton}
          </div>
        </div>
        <SectionHeader title="Personal details" icon={<UserRound size={16} />} />
        <div className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4">
          {[
            { label: 'Full name', value: data.employee.fullName, icon: <UserRound size={14} /> },
            { label: 'Email', value: data.employee.email, icon: <Mail size={14} /> },
            { label: 'Gender', value: employeeGenderLabel(data.employee.gender), icon: <UserRound size={14} /> },
            { label: 'Phone', value: data.employee.phone || 'Not provided', icon: <Phone size={14} /> },
            { label: 'Home address', value: data.employee.address || 'Not provided', icon: <MapPin size={14} /> },
            { label: 'Employee ID', value: data.employee.employeeCode, icon: <BriefcaseBusiness size={14} /> },
            { label: 'Designation', value: data.employee.designation ?? 'Not specified', icon: <BriefcaseBusiness size={14} /> },
            {
              label: 'Joining date',
              value: data.employee.joiningDate
                ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${data.employee.joiningDate}T12:00:00Z`))
                : 'Not specified',
              icon: <CalendarDays size={14} />,
            },
          ].map(detail => (
            <div key={detail.label} className="flex min-w-0 items-start gap-2.5 rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2.5">
              <span className="mt-0.5 text-teal-700">{detail.icon}</span>
              <div className="min-w-0">
                <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{detail.label}</div>
                <div className="mt-0.5 break-words text-[11px] font-semibold text-slate-800">{detail.value}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="surface-solid overflow-hidden">
          <SectionHeader title="Organization & premises" icon={<Building2 size={16} />} />
          <div className="grid gap-2 p-3 sm:p-4">
            <div className="rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2.5">
              <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Organization</div>
              <div className="mt-0.5 text-[12px] font-bold text-slate-900">{data.organisation.name}</div>
            </div>
            <div className="rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400"><MapPin size={11} /> Premises</div>
              <div className="mt-0.5 text-[12px] font-bold text-slate-900">{data.premises.name}</div>
              <div className="mt-1 text-[10px] leading-4 text-slate-500">{data.premises.address}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2.5">
                <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Time zone</div>
                <div className="mt-0.5 text-[10px] font-semibold text-slate-800">{data.premises.timezone}</div>
              </div>
              <div className="rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2.5">
                <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">Attendance radius</div>
                <div className="mt-0.5 text-[10px] font-semibold text-slate-800">{data.premises.allowedRadiusMeters} m</div>
              </div>
            </div>
          </div>
        </section>

        <section className="surface-solid overflow-hidden">
          <SectionHeader title="Organization owner" icon={<UserRound size={16} />} />
          <div className="p-3 sm:p-4">
            <div className="flex items-start gap-3 rounded-lg border border-slate-200/70 bg-slate-50/60 p-3">
              <Avatar name={data.organisation.owner.name ?? 'Organization owner'} size="md" />
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-slate-900">{data.organisation.owner.name ?? 'Organization owner'}</div>
                <a
                  href={`mailto:${data.organisation.owner.email}`}
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 break-all text-[10px] font-medium text-teal-700 hover:text-teal-900"
                >
                  <Mail size={12} className="shrink-0" /> {data.organisation.owner.email}
                </a>
                <p className="mt-2 text-[10px] leading-4 text-slate-500">Contact the owner for help with your employee details or workplace information.</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Security"
          icon={<ShieldCheck size={17} />}
          actions={<Badge tone="success" dot>Protected</Badge>}
        />
        <div className="p-4 sm:p-5">
          <CurrentDeviceSummary />
          <p className="mt-3 text-[10.5px] leading-4 text-slate-500">
            Review other browsers and phones that can still access your account, and sign out sessions you do not recognise.
          </p>
          <button
            type="button"
            onClick={() => setDevicesOpen(true)}
            className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            <MonitorSmartphone size={14} /> Manage logged devices <ChevronRight size={14} />
          </button>
        </div>
      </section>

      {dialogMode && (
        <EmployeeProfileDialog
          mode={dialogMode}
          organisationId={data.organisation.id}
          fullName={data.employee.fullName}
          email={data.employee.email}
          phone={data.employee.phone}
          address={data.employee.address}
          gender={data.employee.gender}
          imageUrl={imageUrl}
          onImageUpdated={onImageUpdated}
          onClose={() => setDialogMode(null)}
        />
      )}
      <LoggedDevicesModal open={devicesOpen} onClose={() => setDevicesOpen(false)} />
    </div>
  );
}
