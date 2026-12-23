import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { SecondaryScreenHeaderContext } from './SecondaryScreenHeaderContext';

export function SecondaryScreenAdapter({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  const [actionsTarget, setActionsTarget] = useState<HTMLDivElement | null>(null);
  return (
    <motion.div
      initial={{ x: 28, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="app-canvas fixed inset-0 z-40 min-h-screen overflow-y-auto"
    >
      <header className="sticky top-0 z-30 flex h-[60px] items-center gap-2.5 border-b border-slate-900/[0.06] bg-[#f6f8fc]/88 px-3 shadow-[0_1px_0_rgba(255,255,255,.7)_inset] backdrop-blur-xl sm:px-5">
        <button
          onClick={onBack}
          aria-label="Back to workspace tabs"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-900/[0.07] bg-white text-slate-600 shadow-[0_1px_2px_rgba(19,23,46,.05)] transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-95"
        >
          <ArrowLeft size={19} />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-sm font-bold tracking-tight text-slate-900">{title}</h1>
        <div ref={setActionsTarget} className="flex shrink-0 items-center gap-1.5" />
      </header>
      <SecondaryScreenHeaderContext.Provider value={{ actionsTarget }}>
        <main>{children}</main>
      </SecondaryScreenHeaderContext.Provider>
    </motion.div>
  );
}
