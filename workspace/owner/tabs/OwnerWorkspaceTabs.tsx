import { CalendarDays, CalendarOff, ChevronRight, Clock3, CloudDownload, Coins, Info, LifeBuoy, PartyPopper, Timer, Users, UsersRound } from 'lucide-react';

const tabs = [
  { label: 'Employees', icon: Users },
  { label: 'Attendance', icon: Clock3 },
  { label: 'Ledger', icon: Coins },
];

const screens = [
  { label: 'Workforce', icon: UsersRound },
  { label: 'Shifts', icon: CalendarDays },
  { label: 'Assignments', icon: CalendarDays },
  { label: 'Overtime', icon: Timer },
  { label: 'Holidays', icon: PartyPopper },
  { label: 'Leave', icon: CalendarOff },
];

const supportScreens = [
  { label: 'Biometric assets', icon: CloudDownload },
  { label: 'Help & support', icon: LifeBuoy },
  { label: 'About', icon: Info },
];

type Placement = 'sidebar' | 'mobile' | 'menu';

export function OwnerWorkspaceTabs({
  active,
  onChange,
  placement = 'sidebar',
}: {
  active: string;
  onChange: (section: string) => void;
  placement?: Placement;
}) {
  if (placement === 'mobile') {
    return (
      <nav
        aria-label="Owner workspace tabs"
        className="fixed inset-x-0 bottom-0 z-30 px-3 pt-2 pb-safe lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around rounded-[12px] border border-white/80 bg-white/92 p-1 shadow-float backdrop-blur-xl">
          {tabs.map(({ label, icon: Icon }) => {
            const isActive = active === label;
            return (
              <button
                key={label}
                onClick={() => onChange(label)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-all duration-200 ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {isActive && <span className="absolute inset-0 rounded-lg bg-gradient-to-b from-[#6f67ff] to-[#5047e0] shadow-[0_6px_14px_-8px_rgba(79,70,229,.65)]" />}
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} className="relative" />
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  if (placement === 'menu') {
    return (
      <nav aria-label="Owner secondary screens" className="grid gap-2">
        {[screens, supportScreens].map((group, groupIndex) => (
          <div key={groupIndex} className="grid gap-2">
            {groupIndex > 0 && <div aria-hidden="true" className="my-0.5 h-px bg-slate-200/80" />}
            {group.map(({ label, icon: Icon }) => {
              const selected = active === label;
              const iconTone = label === 'Shifts' ? 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100' : label === 'Assignments' ? 'bg-violet-50 text-violet-600 group-hover:bg-violet-100' : label === 'Overtime' ? 'bg-amber-50 text-amber-600 group-hover:bg-amber-100' : label === 'Holidays' ? 'bg-rose-50 text-rose-600 group-hover:bg-rose-100' : label === 'Leave' ? 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100' : label === 'Help & support' ? 'bg-sky-50 text-sky-600 group-hover:bg-sky-100' : label === 'Biometric assets' ? 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100' : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200';
              return (
                <button
                  key={label}
                  onClick={() => onChange(label)}
                  aria-current={selected ? 'page' : undefined}
                  className={`group flex min-h-[64px] w-full items-center gap-3.5 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 active:scale-[.99] ${selected ? 'border-indigo-200 bg-gradient-to-r from-indigo-50 to-indigo-50/40 text-indigo-900 shadow-[0_8px_18px_-16px_rgba(79,70,229,.5)]' : 'border-slate-200/80 bg-white/90 text-slate-700 shadow-[0_1px_2px_rgba(19,23,46,.03)] hover:border-indigo-200 hover:bg-white hover:shadow-[0_8px_18px_-16px_rgba(19,23,46,.3)]'}`}
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg transition-colors ${selected ? 'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-600/25' : iconTone}`}>
                    <Icon size={18} strokeWidth={selected ? 2.4 : 2} />
                  </span>
                  <span className="flex-1 text-[13px] font-semibold">{label}</span>
                  {selected && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />}
                  <ChevronRight size={16} className={`transition-transform group-hover:translate-x-0.5 ${selected ? 'text-indigo-500' : 'text-slate-300 group-hover:text-indigo-500'}`} />
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    );
  }

  const dark = true;
  return (
    <nav aria-label="Owner workspace" className="grid gap-4">
      <div>
        <div className={`mb-2 px-3 text-[9px] font-bold tracking-[0.22em] ${dark ? 'text-white/35' : 'text-slate-400'}`}>WORKSPACE</div>
        <div className="grid gap-1">
          {tabs.map(({ label, icon: Icon }) => (
            <NavButton key={label} label={label} Icon={Icon} active={active} onChange={onChange} dark={dark} />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="h-px bg-white/10" />
      <div>
        <div className={`mb-2 px-3 text-[9px] font-bold tracking-[0.22em] ${dark ? 'text-white/35' : 'text-slate-400'}`}>MANAGE</div>
        <div className="grid gap-1">
          {screens.map(({ label, icon: Icon }) => (
            <NavButton key={label} label={label} Icon={Icon} active={active} onChange={onChange} dark={dark} />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="h-px bg-white/10" />
      <div>
        <div className={`mb-2 px-3 text-[9px] font-bold tracking-[0.22em] ${dark ? 'text-white/35' : 'text-slate-400'}`}>SUPPORT</div>
        <div className="grid gap-1">
          {supportScreens.map(({ label, icon: Icon }) => (
            <NavButton key={label} label={label} Icon={Icon} active={active} onChange={onChange} dark={dark} />
          ))}
        </div>
      </div>
    </nav>
  );
}

function NavButton({
  label,
  Icon,
  active,
  onChange,
  dark,
}: {
  label: string;
  Icon: typeof Users;
  active: string;
  onChange: (section: string) => void;
  dark: boolean;
}) {
  const isActive = active === label;
  return (
    <button
      onClick={() => onChange(label)}
      aria-current={isActive ? 'page' : undefined}
      className={`group relative flex h-10 items-center gap-3 rounded-[10px] px-3 text-left text-[12.5px] font-medium transition-all duration-200 ${
        dark
          ? isActive
            ? 'bg-gradient-to-r from-white/[0.11] to-white/[0.04] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-white/10'
            : 'text-white/55 hover:bg-white/[0.05] hover:text-white'
          : isActive
            ? 'bg-indigo-50 font-semibold text-indigo-700 ring-1 ring-indigo-100'
            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
      }`}
    >
      <Icon size={17} strokeWidth={isActive ? 2.4 : 2} className={dark && isActive ? 'text-indigo-200' : ''} />
      <span className="flex-1">{label}</span>
      {isActive && <span className={`h-1.5 w-1.5 rounded-[2px] ${dark ? 'bg-indigo-300 shadow-[0_0_10px_rgba(129,140,248,.8)]' : 'bg-indigo-500'}`} />}
    </button>
  );
}
