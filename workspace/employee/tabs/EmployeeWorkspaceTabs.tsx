import { CalendarDays, Clock3, CloudDownload, Coins, Info, LifeBuoy, UserRound } from 'lucide-react';

export type EmployeeTab = 'Today' | 'My shifts' | 'Overtime' | 'Leave' | 'Holidays' | 'Attendance' | 'Salary' | 'My profile' | 'Biometric assets' | 'About' | 'Help & support' | 'Privacy' | 'Terms';
const tabs = [
  { name: 'Today' as const, icon: Clock3 },
  { name: 'Attendance' as const, icon: CalendarDays },
  { name: 'Salary' as const, icon: Coins },
];
const manageTabs = [
  { name: 'My shifts' as const, icon: CalendarDays },
  { name: 'Overtime' as const, icon: Clock3 },
  { name: 'Leave' as const, icon: CalendarDays },
  { name: 'Holidays' as const, icon: CalendarDays },
];

const supportTabs = [
  { name: 'Biometric assets' as const, icon: CloudDownload },
  { name: 'Help & support' as const, icon: LifeBuoy },
  { name: 'About' as const, icon: Info },
];

const accountTabs = [{ name: 'My profile' as const, icon: UserRound }];

export function EmployeeWorkspaceTabs({
  active,
  onChange,
  placement = 'desktop',
}: {
  active: EmployeeTab;
  onChange: (tab: EmployeeTab) => void;
  placement?: 'desktop' | 'mobile';
}) {
  if (placement === 'mobile') {
    return (
      <nav aria-label="Employee workspace tabs" className="fixed inset-x-0 bottom-0 z-30 px-3 pt-2 pb-safe lg:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-around rounded-[12px] border border-emerald-950/[0.08] bg-[#fbfefc]/95 p-1 shadow-float backdrop-blur-xl">
          {tabs.map(({ name, icon: Icon }) => {
            const isActive = active === name;
            return (
              <button
                key={name}
                onClick={() => onChange(name)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-all duration-200 ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-teal-700'
                }`}
              >
                {isActive && <span className="absolute inset-0 rounded-lg bg-gradient-to-b from-teal-600 to-teal-800 shadow-[0_6px_14px_-8px_rgba(4,120,87,.55)]" />}
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} className="relative" />
                <span className="relative">{name}</span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label="Employee workspace tabs" className="hidden py-8 lg:block">
      <div className="sticky top-24 space-y-1">
        <div className="mb-2 px-3 text-[9px] font-bold tracking-[0.22em] text-white/35">WORKSPACE</div>
        {tabs.map(({ name, icon: Icon }) => {
          const isActive = active === name;
          return (
            <button
              key={name}
              onClick={() => onChange(name)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[12.5px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-teal-300/[0.15] to-teal-300/[0.05] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-teal-100/15'
                  : 'text-white/55 hover:bg-teal-100/[0.06] hover:text-white'
              }`}
            >
              <Icon size={17} strokeWidth={isActive ? 2.4 : 2} className={isActive ? 'text-teal-100' : ''} />
              <span className="flex-1">{name}</span>
              {isActive && <span className="h-1.5 w-1.5 rounded-[2px] bg-teal-200 shadow-[0_0_10px_rgba(45,212,191,.75)]" />}
            </button>
          );
        })}
        <div aria-hidden="true" className="my-3 h-px bg-white/10" />
        <div className="mb-2 px-3 text-[9px] font-bold tracking-[0.22em] text-white/35">MANAGE</div>
        {manageTabs.map(({ name, icon: Icon }) => {
          const isActive = active === name;
          return (
            <button
              key={name}
              onClick={() => onChange(name)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[12.5px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-teal-300/[0.15] to-teal-300/[0.05] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-teal-100/15'
                  : 'text-white/55 hover:bg-teal-100/[0.06] hover:text-white'
              }`}
            >
              <Icon size={17} strokeWidth={isActive ? 2.4 : 2} className={isActive ? 'text-teal-100' : ''} />
              <span className="flex-1">{name}</span>
              {isActive && <span className="h-1.5 w-1.5 rounded-[2px] bg-teal-200 shadow-[0_0_10px_rgba(45,212,191,.75)]" />}
            </button>
          );
        })}
        <div aria-hidden="true" className="my-3 h-px bg-white/10" />
        <div className="mb-2 px-3 text-[9px] font-bold tracking-[0.22em] text-white/35">SUPPORT</div>
        {supportTabs.map(({ name, icon: Icon }) => {
          const isActive = active === name;
          return (
            <button
              key={name}
              onClick={() => onChange(name)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[12.5px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-teal-300/[0.15] to-teal-300/[0.05] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-teal-100/15'
                  : 'text-white/55 hover:bg-teal-100/[0.06] hover:text-white'
              }`}
            >
              <Icon size={17} strokeWidth={isActive ? 2.4 : 2} className={isActive ? 'text-teal-100' : ''} />
              <span className="flex-1">{name}</span>
              {isActive && <span className="h-1.5 w-1.5 rounded-[2px] bg-teal-200 shadow-[0_0_10px_rgba(45,212,191,.75)]" />}
            </button>
          );
        })}
        <div aria-hidden="true" className="my-3 h-px bg-white/10" />
        <div className="mb-2 px-3 text-[9px] font-bold tracking-[0.22em] text-white/35">ACCOUNT</div>
        {accountTabs.map(({ name, icon: Icon }) => {
          const isActive = active === name;
          return (
            <button
              key={name}
              onClick={() => onChange(name)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[12.5px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-teal-300/[0.15] to-teal-300/[0.05] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-teal-100/15'
                  : 'text-white/55 hover:bg-teal-100/[0.06] hover:text-white'
              }`}
            >
              <Icon size={17} strokeWidth={isActive ? 2.4 : 2} className={isActive ? 'text-teal-100' : ''} />
              <span className="flex-1">{name}</span>
              {isActive && <span className="h-1.5 w-1.5 rounded-[2px] bg-teal-200 shadow-[0_0_10px_rgba(45,212,191,.75)]" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
