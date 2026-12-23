import { Building2, CalendarDays, ChevronRight, Clock3, CloudDownload, Info, LifeBuoy, LogOut, MapPin, Scale, ShieldCheck, Timer } from 'lucide-react';
import { Avatar } from '../../shared/Components';
import type { EmployeeTab } from '../tabs/EmployeeWorkspaceTabs';

export default function EmployeeMenu({
  employeeName,
  designation,
  imageUrl,
  organisationName,
  organisationLogoUrl,
  premisesName,
  section,
  onNavigate,
  onLogout,
}: {
  employeeName: string;
  designation: string | null;
  imageUrl: string | null;
  organisationName: string;
  organisationLogoUrl: string | null;
  premisesName: string | undefined;
  section: EmployeeTab;
  onNavigate: (tab: EmployeeTab) => void;
  onLogout: () => void;
}) {
  const manageLinks: Array<{ label: string; icon: typeof CalendarDays; target: EmployeeTab }> = [
    { label: 'My shifts', icon: CalendarDays, target: 'My shifts' },
    { label: 'Overtime', icon: Timer, target: 'Overtime' },
    { label: 'Leave', icon: Clock3, target: 'Leave' },
    { label: 'Holidays', icon: CalendarDays, target: 'Holidays' },
  ];
  const supportLinks: Array<{ label: string; icon: typeof LifeBuoy; target: EmployeeTab }> = [
    { label: 'Biometric assets', icon: CloudDownload, target: 'Biometric assets' },
    { label: 'Help & support', icon: LifeBuoy, target: 'Help & support' },
    { label: 'About', icon: Info, target: 'About' },
  ];
  function renderNavigationItem(label: string, Icon: typeof CalendarDays, target: EmployeeTab) {
    const selected = section === target;
    return (
      <button
        key={label}
        onClick={() => onNavigate(target)}
        aria-current={selected ? 'page' : undefined}
        className={`group flex min-h-[64px] w-full items-center gap-3.5 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 active:scale-[.99] ${selected ? 'border-teal-200 bg-gradient-to-r from-teal-50 to-teal-50/40 text-teal-900 shadow-[0_8px_18px_-16px_rgba(13,148,136,.45)]' : 'border-slate-200/80 bg-white/90 text-slate-700 shadow-[0_1px_2px_rgba(19,23,46,.03)] hover:border-teal-200 hover:bg-white hover:shadow-[0_8px_18px_-16px_rgba(19,23,46,.3)]'}`}
      >
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg transition-colors ${selected ? 'bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-md shadow-teal-700/25' : 'bg-teal-50 text-teal-700 group-hover:bg-teal-100'}`}>
          <Icon size={18} strokeWidth={selected ? 2.4 : 2} />
        </span>
        <span className="flex-1 text-[13px] font-semibold">{label}</span>
        {selected && <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />}
        <ChevronRight size={16} className={`transition-transform group-hover:translate-x-0.5 ${selected ? 'text-teal-600' : 'text-slate-300 group-hover:text-teal-600'}`} />
      </button>
    );
  }

  return (
    <>
      <div className="mb-5 w-full rounded-xl border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/60 p-3.5 shadow-[0_1px_2px_rgba(19,23,46,.04)]">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-teal-50 to-teal-100/80 text-teal-700 ring-1 ring-inset ring-teal-200/60">
            {organisationLogoUrl ? <img src={organisationLogoUrl} alt="" className="h-full w-full object-cover" /> : <Building2 size={18} strokeWidth={1.9} />}
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-[13px] font-semibold text-slate-900">{organisationName}</strong>
            <span className="mt-1.5 flex min-w-0 items-center gap-1 border-t border-slate-200/70 pt-1.5 text-[10px] text-slate-500">
              <MapPin size={11} className="shrink-0" />
              <span className="truncate">{premisesName ?? 'Workspace'}</span>
            </span>
          </div>
          <span className="rounded-md bg-teal-50 px-2 py-1 text-[9px] font-semibold text-teal-700 ring-1 ring-inset ring-teal-200/70">Employee</span>
        </div>
      </div>

      <nav aria-label="Employee managed screens" className="grid gap-2">
        <p className="px-1 text-[9px] font-bold tracking-[0.2em] text-slate-400">MANAGE</p>
        {manageLinks.map(({ label, icon: Icon, target }) => renderNavigationItem(label, Icon, target))}
      </nav>

      <nav aria-label="Employee support" className="mt-5 grid gap-2">
        <p className="px-1 text-[9px] font-bold tracking-[0.2em] text-slate-400">SUPPORT</p>
        {supportLinks.map(({ label, icon: Icon, target }) => renderNavigationItem(label, Icon, target))}
        <div aria-hidden="true" className="my-1 h-px bg-slate-200/80" />
        <div className="grid grid-cols-2 gap-2">
          {([
            { label: 'Privacy', icon: ShieldCheck, target: 'Privacy' as const },
            { label: 'Terms', icon: Scale, target: 'Terms' as const },
          ]).map(({ label, icon: Icon, target }) => {
            const selected = section === target;
            return (
              <button
                key={label}
                onClick={() => onNavigate(target)}
                aria-current={selected ? 'page' : undefined}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-[10.5px] font-semibold transition ${selected ? 'border-teal-200 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-800'}`}
              >
                <Icon size={13} /> {label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="mt-auto pt-5">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/60 p-3 shadow-[0_1px_2px_rgba(19,23,46,.04)]">
          <button
            type="button"
            onClick={() => onNavigate('My profile')}
            aria-current={section === 'My profile' ? 'page' : undefined}
            aria-label="Open profile"
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            <Avatar name={employeeName} imageUrl={imageUrl} size="sm" />
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-[11px] font-semibold text-slate-800">{employeeName}</strong>
              <span className="block text-[10px] text-slate-400">{designation ?? 'Employee account'}</span>
            </span>
            <ChevronRight size={14} className="shrink-0 text-slate-300" />
          </button>
          <button
            onClick={onLogout}
            className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-rose-50 px-3 text-[10px] font-semibold text-rose-600 ring-1 ring-inset ring-rose-200/60 transition hover:bg-rose-100"
            aria-label="Sign out"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>
    </>
  );
}
