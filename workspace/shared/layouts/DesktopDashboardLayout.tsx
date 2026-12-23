import type { ReactNode } from 'react';

export function DesktopDashboardLayout({ sidebar, header, theme = 'owner' }: { sidebar: ReactNode; header: ReactNode; theme?: 'owner' | 'employee' }) {
  return (
    <>
      <aside className={`${theme === 'employee' ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(45,212,191,.18),transparent_46%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,.12),transparent_52%),linear-gradient(160deg,#0f3b39_0%,#0a2b2d_55%,#071f23_100%)]' : 'mesh-ink'} isolate fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col overflow-x-hidden overflow-y-auto border-r border-white/10 px-4 py-6 text-white lg:flex`}>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-20 overflow-hidden" aria-hidden="true">
          <div className={`absolute -right-16 -top-20 h-56 w-56 rounded-full blur-3xl ${theme === 'employee' ? 'bg-teal-300/20' : 'bg-indigo-400/25'}`} />
          <div className={`absolute -left-20 top-28 h-44 w-44 rounded-full blur-3xl ${theme === 'employee' ? 'bg-emerald-300/10' : 'bg-violet-400/12'}`} />
        </div>
        <div className="relative z-10 flex min-h-full flex-col">{sidebar}</div>
      </aside>
      <header className={`fixed right-0 top-0 z-20 hidden h-[72px] items-center justify-between border-b px-6 shadow-[0_1px_0_rgba(255,255,255,.7)_inset] backdrop-blur-xl lg:left-[248px] lg:flex xl:px-8 ${theme === 'employee' ? 'border-emerald-950/[0.07] bg-[#f9fcfa]/85' : 'border-slate-900/[0.06] bg-white/80'}`}>
        {header}
      </header>
    </>
  );
}
