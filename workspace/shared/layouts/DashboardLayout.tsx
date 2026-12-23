import type { ReactNode } from 'react';

/** Places one shared page body below the responsive role-specific dashboard chrome. */
export function DashboardLayout({ children, mainClassName = '', theme = 'owner' }: { children: ReactNode; mainClassName?: string; theme?: 'owner' | 'employee' }) {
  return (
    <div data-theme={theme} className={`${theme === 'employee' ? 'bg-[linear-gradient(180deg,#f6faf8_0%,#f1f7f4_100%)]' : 'app-canvas'} relative min-h-dvh text-slate-900`}>
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className={`absolute -right-40 top-24 h-96 w-96 rounded-full blur-3xl ${theme === 'employee' ? 'bg-teal-400/[0.12]' : 'bg-indigo-400/[0.1]'}`} />
        <div className={`absolute -left-44 bottom-10 h-96 w-96 rounded-full blur-3xl ${theme === 'employee' ? 'bg-teal-300/[0.1]' : 'bg-indigo-300/[0.07]'}`} />
      </div>
      <main className={`relative min-h-dvh w-full pb-[calc(7rem+env(safe-area-inset-bottom))] lg:ml-[248px] lg:w-[calc(100%-248px)] lg:pb-10 lg:pt-[72px] ${mainClassName}`}>{children}</main>
    </div>
  );
}
