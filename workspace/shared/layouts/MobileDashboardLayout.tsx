import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Menu, X } from 'lucide-react';

export function MobileDashboardLayout({
  brand,
  menuBrand,
  title,
  actions,
  navigation,
  menu,
  menuOpen = false,
  onMenuOpenChange,
  theme = 'owner',
}: {
  brand: ReactNode;
  menuBrand?: ReactNode;
  title?: string;
  actions?: ReactNode;
  navigation?: ReactNode;
  menu?: ReactNode;
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
  theme?: 'owner' | 'employee';
}) {
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  return (
    <>
      <header className={`sticky top-0 z-30 flex h-[68px] items-center justify-between gap-2 border-b px-3 shadow-[0_1px_0_rgba(255,255,255,.7)_inset] backdrop-blur-xl lg:hidden ${theme === 'employee' ? 'border-emerald-950/[0.07] bg-[#f1f8f5]/92' : 'border-slate-900/[0.06] bg-[#f6f8fc]/90'}`}>
        <div className="flex min-w-0 items-center gap-2">
          {menu && (
            <button
              onClick={() => onMenuOpenChange?.(true)}
              aria-label="Open workspace menu"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-900/[0.07] bg-white/85 text-slate-600 shadow-[0_1px_2px_rgba(19,23,46,.05)] transition hover:bg-white active:scale-95 ${theme === 'employee' ? 'hover:border-teal-200 hover:text-teal-700' : 'hover:border-indigo-200 hover:text-indigo-600'}`}
            >
              <Menu size={19} />
            </button>
          )}
          <div className="min-w-0">
            {brand}
            {title && <span className="ml-2 text-xs font-semibold text-slate-600">{title}</span>}
          </div>
        </div>
        {actions && <div className="ml-1 flex shrink-0 items-center gap-1.5">{actions}</div>}
      </header>

      {menu && (
        <>
          <button
            className={`fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            aria-label="Close workspace menu"
            tabIndex={menuOpen ? 0 : -1}
            onClick={() => onMenuOpenChange?.(false)}
          />
          <aside
            aria-label="Workspace menu"
            aria-hidden={!menuOpen}
            className={`scrollbar-hidden fixed inset-0 z-50 flex flex-col overflow-y-auto px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-[24px_0_60px_-30px_rgba(13,16,34,.55)] transition-transform duration-300 ease-out lg:hidden ${theme === 'employee' ? 'bg-[linear-gradient(180deg,#f8fcfa_0%,#f1f8f4_100%)]' : 'bg-[linear-gradient(180deg,#fbfcff_0%,#f3f5fb_100%)]'} ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}
          >
            <div className="mb-5 flex min-h-12 items-center justify-between border-b border-slate-900/[0.07] px-1 pb-4">
              {menuBrand ?? brand}
              <button
                onClick={() => onMenuOpenChange?.(false)}
                aria-label="Close workspace menu"
                className={`grid h-10 w-10 place-items-center rounded-lg border border-slate-900/[0.07] bg-white/85 text-slate-500 shadow-[0_1px_2px_rgba(19,23,46,.05)] transition hover:bg-white active:scale-95 ${theme === 'employee' ? 'hover:border-teal-200 hover:text-teal-700' : 'hover:border-indigo-200 hover:text-indigo-600'}`}
              >
                <X size={18} />
              </button>
            </div>
            {menu}
          </aside>
        </>
      )}

      {navigation && <div className="lg:hidden">{navigation}</div>}
    </>
  );
}
