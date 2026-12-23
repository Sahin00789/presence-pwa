import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LifeBuoy, Mail, MessageCircle, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import { APP_NAME, SUPPORT_EMAIL, SUPPORT_WHATSAPP, supportMailto, supportWhatsappUrl } from '../../../app/appInfo';
import { Brand } from '../Components';
import {
  AboutContent,
  HelpContent,
  PrivacyContent,
  TermsContent,
  type InfoPageKey,
} from './InfoContent';

const pageMeta: Record<InfoPageKey, { title: string; label: string; icon: typeof LifeBuoy }> = {
  about: { title: 'About Presence', label: 'About', icon: Sparkles },
  help: { title: 'Help & support', label: 'Help', icon: LifeBuoy },
  privacy: { title: 'Privacy Policy', label: 'Privacy', icon: ShieldCheck },
  terms: { title: 'Terms of Service', label: 'Terms', icon: Scale },
};

const navItems: InfoPageKey[] = ['about', 'help', 'privacy', 'terms'];

export function PublicInfoPage({ page }: { page: InfoPageKey }) {
  const meta = pageMeta[page];

  useEffect(() => {
    document.title = `${meta.title} · ${APP_NAME}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      document.title = 'Presence — Be Present, Be Productive';
    };
  }, [meta.title]);

  return (
    <div className="app-canvas flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-900/[0.06] bg-white/82 shadow-[0_1px_0_rgba(255,255,255,.7)_inset] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="Presence home" className="rounded-lg transition hover:opacity-80">
            <Brand compact />
          </Link>
          <nav aria-label="Information pages" className="hidden items-center gap-1 md:flex">
            {navItems.map(key => {
              const item = pageMeta[key];
              const active = key === page;
              return (
                <Link
                  key={key}
                  to={`/${key}`}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition ${
                    active ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <item.icon size={13} /> {item.label}
                </Link>
              );
            })}
          </nav>
          <Link to="/auth" className="btn-primary h-9 shrink-0 px-3 text-[11px]">
            <ArrowLeft size={14} /> Sign in
          </Link>
        </div>
        <nav aria-label="Information pages" className="scrollbar-slim flex gap-1 overflow-x-auto px-4 pb-2.5 md:hidden">
          {navItems.map(key => {
            const item = pageMeta[key];
            const active = key === page;
            return (
              <Link
                key={key}
                to={`/${key}`}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[10px] font-semibold transition ${
                  active ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                <item.icon size={12} /> {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        {page === 'about' && <AboutContent />}
        {page === 'help' && <HelpContent />}
        {page === 'privacy' && <PrivacyContent />}
        {page === 'terms' && <TermsContent />}
      </main>

      <footer className="border-t border-slate-900/[0.06] bg-white/55">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-5 text-[10px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/" className="transition hover:text-indigo-700">Why Presence</Link>
            <Link to="/about" className="transition hover:text-indigo-700">About</Link>
            <Link to="/help" className="transition hover:text-indigo-700">Help</Link>
            <Link to="/privacy" className="transition hover:text-indigo-700">Privacy</Link>
            <Link to="/terms" className="transition hover:text-indigo-700">Terms</Link>
            <a href={supportMailto()} className="inline-flex items-center gap-1.5 transition hover:text-indigo-700">
              <Mail size={11} /> {SUPPORT_EMAIL}
            </a>
            <a href={supportWhatsappUrl()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-emerald-700">
              <MessageCircle size={11} /> {SUPPORT_WHATSAPP}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
