import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Coins,
  Fingerprint,
  LifeBuoy,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  APP_NAME,
  APP_TAGLINE,
  APP_VERSION,
  SUPPORT_EMAIL,
  supportMailto,
  supportWhatsappUrl,
} from '../../../app/appInfo';
import { Avatar, Badge, Brand } from '../../shared/Components';

const navLinks = [
  { href: '#features', label: 'Features', icon: Sparkles },
  { href: '#roles', label: 'For teams', icon: Users },
  { href: '#how-it-works', label: 'How it works', icon: CalendarDays },
  { href: '#security', label: 'Privacy', icon: ShieldCheck },
  { href: '#faq', label: 'FAQ', icon: LifeBuoy },
];

const trustPoints = ['Passwordless sign-in', 'Installable on mobile', 'Foreground-only location'];

const features = [
  {
    icon: Clock3,
    title: 'Live attendance',
    detail: 'Arrivals, departures, late minutes, and half-shift context appear the moment they happen — no chasing messages.',
  },
  {
    icon: CalendarDays,
    title: 'Schedules that stay clear',
    detail: 'Reusable weekday shifts and dated assignments keep every working week understandable for the whole team.',
  },
  {
    icon: Coins,
    title: 'Earnings you can trace',
    detail: 'An append-only ledger gives owners and employees the same trusted record of posted earnings.',
  },
  {
    icon: ScanFace,
    title: 'Face check with liveness',
    detail: 'When enabled, arrival and departure can require a live on-device face match plus a blink challenge.',
  },
  {
    icon: MapPin,
    title: 'Consent-first location',
    detail: 'Presence asks for one foreground location fix per attendance event. Never background or periodic GPS.',
  },
  {
    icon: Smartphone,
    title: 'Feels like an app',
    detail: 'Install Presence to the home screen for a fast, focused workspace that opens straight to the day.',
  },
];

const ownerPoints = [
  'One dashboard for employees, shifts, arrivals, and leave',
  'Dated shift assignments with pay snapshots',
  'Face enrollment and attendance history in one place',
  'Posted monthly earnings with a clear audit trail',
];

const employeePoints = [
  'Today’s shift, arrival and departure in one tap',
  'Upcoming schedule, holidays, and leave requests',
  'Salary view with every posted ledger entry',
  'Overtime, profile, and logged devices you control',
];

const steps = [
  {
    title: 'Create your workspace',
    detail: 'Add your organisation and premises, then set the time zone and attendance radius that fit how you work.',
  },
  {
    title: 'Add your team',
    detail: 'Create employee records and assign weekday shifts. Employees join the workspace you already control.',
  },
  {
    title: 'Run the day with confidence',
    detail: 'Attendance, leave, overtime, and earnings stay in sync — so owners and employees see the same story.',
  },
];

const securityPoints = [
  {
    icon: Fingerprint,
    title: 'Passwordless by default',
    detail: 'Sign in with Google or a one-time email code. Short-lived access tokens and rotating refresh cookies keep sessions safe.',
  },
  {
    icon: ShieldCheck,
    title: 'Scoped to your workspace',
    detail: 'Owners see their organisation. Employees see their own record. Role-scoped access is enforced by the API, not the screen.',
  },
  {
    icon: MapPin,
    title: 'Private by design',
    detail: 'No background tracking and no advertising cookies. Face verification runs on-device and stores no camera photos or video.',
  },
];

const faqs = [
  {
    question: 'Who can create a Presence account?',
    answer:
      'Owners can register a new workspace from this page. Employee accounts are created by their organisation owner, so employees join with the email their workplace added.',
  },
  {
    question: 'How do employees sign in?',
    answer:
      'Choose Employee on the sign-in screen, then continue with Google or a one-time email code. If your workspace is missing, ask your owner to add or re-enable your record.',
  },
  {
    question: 'How does attendance location work?',
    answer:
      'Presence requests a single foreground location fix when an arrival or departure is recorded and checks it against the premises radius. It does not collect background or periodic GPS.',
  },
  {
    question: 'Can Presence run on a phone?',
    answer:
      'Yes. Presence is a mobile-first PWA. Open it in a supported browser and add it to your home screen for a standalone, app-like experience with a lightweight offline shell.',
  },
  {
    question: 'How are earnings recorded?',
    answer:
      'Earnings are posted to an append-only ledger by the organisation. Employees can review entries in their salary view, and owners can trace the shift or adjustment behind each amount.',
  },
];

const teamPreview: Array<{
  name: string;
  role: string;
  status: string;
  tone: 'success' | 'brand' | 'warning';
  time: string;
}> = [
  { name: 'Aarav Mehta', role: 'Barista', status: 'On shift', tone: 'success', time: '9:00 – 17:00' },
  { name: 'Ishita Rao', role: 'Floor lead', status: 'Arrived 8:56', tone: 'brand', time: '8:30 – 16:30' },
  { name: 'Neel Kapoor', role: 'Kitchen', status: 'On leave', tone: 'warning', time: '12:00 – 20:00' },
];

function BrandBanner({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Brand compact />;

  const dimensions = size === 'lg' ? 'h-12 sm:h-14' : 'h-9 sm:h-10';

  return (
    <img
      src="/brand/presence-branding.jpg"
      alt="Presence — Be Present, Be Productive"
      onError={() => setFailed(true)}
      className={`w-auto object-contain object-left ${dimensions}`}
    />
  );
}

function SideNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 80);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />

          <motion.aside
            id="marketing-sidenav"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="marketing-sidenav-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-[400px] flex-col border-l border-slate-900/[0.07] bg-white shadow-[-32px_0_80px_-40px_rgba(13,17,36,.5)]"
          >
            <div ref={panelRef} className="flex h-full flex-col">
              <header className="flex items-center justify-between gap-3 border-b border-slate-900/[0.06] px-5 py-4">
                <BrandBanner />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation"
                  className="btn-ghost grid h-9 w-9 place-items-center rounded-full"
                >
                  <X size={17} />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                <p id="marketing-sidenav-title" className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                  Explore Presence
                </p>

                <nav aria-label="Marketing sections" className="mt-3 grid gap-1.5">
                  <Link
                    to="/"
                    onClick={onClose}
                    className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition hover:border-indigo-100 hover:bg-indigo-50/70"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/70 transition group-hover:bg-white group-hover:text-indigo-700">
                      <ArrowLeft size={16} />
                    </span>
                    <span className="flex-1 text-[13px] font-semibold text-slate-800">Back to home</span>
                    <ArrowUpRight size={15} className="text-slate-300 transition group-hover:text-indigo-500" />
                  </Link>
                  <div className="my-1 h-px bg-slate-900/[0.06]" aria-hidden="true" />
                  {navLinks.map(link => {
                    const Icon = link.icon;
                    return (
                      <a
                        key={link.href}
                        href={link.href}
                        onClick={onClose}
                        className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition hover:border-indigo-100 hover:bg-indigo-50/70"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100 transition group-hover:bg-white group-hover:text-indigo-700">
                          <Icon size={16} />
                        </span>
                        <span className="flex-1 text-[13px] font-semibold text-slate-800">{link.label}</span>
                        <ArrowUpRight size={15} className="text-slate-300 transition group-hover:text-indigo-500" />
                      </a>
                    );
                  })}
                </nav>

                <div className="mt-6 grid gap-2">
                  <Link
                    to="/auth?register=1"
                    onClick={onClose}
                    className="btn-primary h-11 w-full text-[12px]"
                  >
                    Create your workspace <ArrowRight size={15} />
                  </Link>
                  <Link to="/auth" onClick={onClose} className="btn-ghost h-11 w-full text-[12px]">
                    Sign in to your workspace
                  </Link>
                </div>
              </div>

              <footer className="border-t border-slate-900/[0.06] bg-slate-50/60 px-5 py-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-semibold text-slate-400">
                  <Link to="/about" onClick={onClose} className="transition hover:text-indigo-700">About</Link>
                  <Link to="/help" onClick={onClose} className="transition hover:text-indigo-700">Help</Link>
                  <Link to="/privacy" onClick={onClose} className="transition hover:text-indigo-700">Privacy</Link>
                  <Link to="/terms" onClick={onClose} className="transition hover:text-indigo-700">Terms</Link>
                </div>
                <div className="mt-3 grid gap-1.5">
                  <a
                    href={supportMailto()}
                    className="inline-flex items-center gap-2 text-[10.5px] font-semibold text-slate-500 transition hover:text-indigo-700"
                  >
                    <Mail size={12} /> {SUPPORT_EMAIL}
                  </a>
                  <a
                    href={supportWhatsappUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-[10.5px] font-semibold text-slate-500 transition hover:text-emerald-700"
                  >
                    <MessageCircle size={12} /> WhatsApp support
                  </a>
                </div>
              </footer>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function SectionHeading({
  eyebrow,
  title,
  detail,
  align = 'center',
}: {
  eyebrow: string;
  title: string;
  detail: string;
  align?: 'center' | 'left';
}) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}>
      <span className="eyebrow inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50/80 px-2.5 py-1 text-indigo-700">
        <Sparkles size={11} /> {eyebrow}
      </span>
      <h2 className="mt-4 font-display text-3xl font-extrabold leading-[1.1] tracking-[-0.045em] text-slate-950 sm:text-4xl">
        {title}
      </h2>
      <p className="mt-3 text-[12.5px] leading-6 text-slate-500 sm:text-[13px]">{detail}</p>
    </div>
  );
}

function PreviewPanel() {
  return (
    <div className="relative mx-auto w-full max-w-[440px] lg:max-w-[520px] xl:max-w-[580px] 2xl:max-w-[640px]">
      <div className="pointer-events-none absolute -inset-8 rounded-[36px] bg-gradient-to-br from-indigo-300/25 via-white/0 to-sky-300/20 blur-2xl" aria-hidden="true" />

      <div className="relative rounded-[20px] border border-white/85 bg-gradient-to-b from-white/97 to-white/90 p-4 shadow-[0_2px_6px_rgba(19,23,46,.05),0_40px_90px_-42px_rgba(36,40,96,.5)] backdrop-blur-xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/25 ring-1 ring-inset ring-white/15">
              <Building2 size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Owner workspace</p>
              <p className="truncate text-[12.5px] font-bold text-slate-900">Northline Studio</p>
            </div>
          </div>
          <Badge tone="success" dot>Live</Badge>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: 'Present', value: '8', tone: 'text-emerald-600 bg-emerald-50 ring-emerald-200/60' },
            { label: 'On shift', value: '5', tone: 'text-indigo-600 bg-indigo-50 ring-indigo-200/60' },
            { label: 'Late', value: '1', tone: 'text-amber-600 bg-amber-50 ring-amber-200/60' },
          ].map(item => (
            <div key={item.label} className={`rounded-xl px-2.5 py-2.5 ring-1 ring-inset ${item.tone}`}>
              <p className="text-[9px] font-semibold opacity-75">{item.label}</p>
              <p className="mt-0.5 font-display text-xl font-extrabold leading-none tracking-tight">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 overflow-hidden rounded-xl border border-slate-900/[0.07] bg-white/80">
          <div className="flex items-center justify-between gap-2 border-b border-slate-900/[0.06] bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">Today · Attendance</span>
            <span className="text-[10px] font-semibold text-indigo-600">View all</span>
          </div>
          <ul className="divide-y divide-slate-900/[0.05]">
            {teamPreview.map(member => (
              <li key={member.name} className="flex items-center gap-3 px-3.5 py-2.5">
                <Avatar name={member.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-semibold text-slate-900">{member.name}</p>
                  <p className="mt-0.5 text-[9.5px] text-slate-400">{member.role} · {member.time}</p>
                </div>
                <Badge tone={member.tone}>{member.status}</Badge>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/70 p-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">Next shift</p>
            <p className="mt-1.5 text-[12px] font-bold text-slate-900">Evening · 12:00</p>
            <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-slate-400">
              <Clock3 size={10} /> 4 teammates scheduled
            </p>
          </div>
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 p-3 text-white shadow-md shadow-indigo-600/20">
            <div className="pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-white/15 blur-xl" aria-hidden="true" />
            <p className="relative text-[9px] font-bold uppercase tracking-[0.14em] text-indigo-100/80">Posted this month</p>
            <p className="relative mt-1.5 font-display text-lg font-extrabold leading-none tracking-tight">₹48,500</p>
            <p className="relative mt-1 flex items-center gap-1 text-[9.5px] text-indigo-100/80">
              <Coins size={10} /> Append-only ledger
            </p>
          </div>
        </div>
      </div>

      <div className="absolute -left-4 top-28 hidden items-center gap-2 rounded-xl border border-white/90 bg-white/95 px-3 py-2 shadow-[0_16px_36px_-22px_rgba(36,40,96,.5)] backdrop-blur sm:flex">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200/70">
          <ShieldCheck size={14} />
        </span>
        <div>
          <p className="text-[10px] font-semibold text-slate-900">Arrival verified</p>
          <p className="text-[9px] text-slate-400">Face + premises check</p>
        </div>
      </div>

      <div className="absolute -right-4 bottom-20 hidden items-center gap-2 rounded-xl border border-white/90 bg-white/95 px-3 py-2 shadow-[0_16px_36px_-22px_rgba(36,40,96,.5)] backdrop-blur lg:flex">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200/70">
          <CalendarDays size={14} />
        </span>
        <div>
          <p className="text-[10px] font-semibold text-slate-900">Leave approved</p>
          <p className="text-[9px] text-slate-400">Ledger settled</p>
        </div>
      </div>
    </div>
  );
}

function PhonePreview() {
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div className="pointer-events-none absolute -inset-6 rounded-[42px] bg-gradient-to-br from-teal-200/30 via-white/0 to-indigo-200/25 blur-2xl" aria-hidden="true" />
      <div className="relative rounded-[2.3rem] border-[9px] border-slate-900/95 bg-slate-900 shadow-[0_40px_80px_-34px_rgba(13,17,36,.65)]">
        <div className="rounded-[1.7rem] bg-gradient-to-b from-slate-50 to-white p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar name="Ishita Rao" size="sm" />
              <div>
                <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-slate-400">Employee</p>
                <p className="text-[10.5px] font-bold text-slate-900">Ishita Rao</p>
              </div>
            </div>
            <Badge tone="brand">Today</Badge>
          </div>

          <div className="mt-3 rounded-xl border border-teal-200/70 bg-gradient-to-br from-teal-50 to-white p-3">
            <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-teal-700/70">Morning shift</p>
            <p className="mt-1 font-display text-xl font-extrabold tracking-tight text-slate-950">9:00 – 17:00</p>
            <p className="mt-0.5 text-[9.5px] text-slate-500">Floor lead · Main studio</p>
            <div className="mt-2 flex items-center gap-1.5 text-[9px] font-medium text-emerald-700">
              <MapPin size={10} /> Inside premises radius
            </div>
          </div>

          <div className="btn-primary mt-3 h-10 w-full text-[11px]">
            <Clock3 size={14} /> Clock in
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-inset ring-slate-900/[0.05]">
              <p className="text-[8px] font-semibold text-slate-400">This month</p>
              <p className="mt-0.5 text-[11px] font-bold text-slate-900">₹18,240</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-inset ring-slate-900/[0.05]">
              <p className="text-[8px] font-semibold text-slate-400">Face check</p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-emerald-600"><Check size={10} strokeWidth={3} /> Ready</p>
            </div>
          </div>
          <p className="mt-2.5 text-center text-[8px] text-slate-400">Private by default · No background GPS</p>
        </div>
      </div>
      <div className="absolute -right-3 top-1/3 hidden items-center gap-2 rounded-xl border border-white/90 bg-white/95 px-2.5 py-2 shadow-lg backdrop-blur sm:flex lg:-right-8">
        <span className="grid h-6 w-6 place-items-center rounded-md bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200/70">
          <ScanFace size={13} />
        </span>
        <p className="text-[9px] font-semibold text-slate-700">Liveness check</p>
      </div>
    </div>
  );
}

export function MarketingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${APP_NAME} — Attendance, shifts and earnings for small teams`;
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-canvas min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-slate-900/[0.06] bg-white/82 shadow-[inset_0_1px_0_rgba(255,255,255,.75)] backdrop-blur-xl">
        <div className="mx-auto flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
          <Link to="/" aria-label="Presence marketing home" className="shrink-0 rounded-lg transition hover:opacity-80">
            <BrandBanner />
          </Link>

          <nav aria-label="Marketing sections" className="hidden items-center gap-1 lg:flex">
            <Link to="/" className="inline-flex h-8 items-center rounded-lg px-2.5 text-[11px] font-semibold text-slate-500 transition hover:bg-indigo-50/70 hover:text-indigo-700">
              Home
            </Link>
            {navLinks.map(link => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex h-8 items-center rounded-lg px-2.5 text-[11px] font-semibold text-slate-500 transition hover:bg-indigo-50/70 hover:text-indigo-700"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/auth" className="btn-ghost hidden h-9 px-3.5 text-[11px] sm:inline-flex">
              Sign in
            </Link>
            <Link to="/auth?register=1" className="btn-primary h-9 px-3 text-[11px] sm:px-4">
              Get started <ArrowRight size={14} />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(open => !open)}
              aria-expanded={menuOpen}
              aria-controls="marketing-sidenav"
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              className="btn-ghost grid h-9 w-9 place-items-center"
            >
              {menuOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>
      </header>

      <SideNav open={menuOpen} onClose={closeMenu} />

      <main>
        {/* Hero */}
        <section className="relative">
          <div className="pointer-events-none absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-indigo-300/25 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-40 top-20 h-[30rem] w-[30rem] rounded-full bg-sky-200/25 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(20,25,50,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(20,25,50,.035)_1px,transparent_1px)] bg-[size:52px_52px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" aria-hidden="true" />

          <div className="relative mx-auto grid w-full items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-10 lg:pb-24 lg:pt-20 lg:px-8 xl:px-12 2xl:px-16">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/70 bg-white/75 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700 shadow-[0_1px_2px_rgba(19,23,46,.04)] backdrop-blur">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                Attendance, shifts &amp; earnings
              </span>

              <h1 className="mt-5 font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.055em] text-slate-950 sm:text-6xl xl:text-7xl">
                The working day,
                <br />
                <span className="text-gradient">in one clear view.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-[13px] leading-6 text-slate-500 sm:text-sm sm:leading-7">
                Presence brings attendance, scheduling, leave, overtime, and posted earnings into one calm workspace — for the people who run the team and the people who show up.
              </p>

              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                <Link to="/auth?register=1" className="btn-primary h-12 px-6 text-sm">
                  Create your workspace <ArrowRight size={16} />
                </Link>
                <Link to="/auth" className="btn-ghost h-12 px-6 text-sm">
                  Sign in to Presence
                </Link>
              </div>

              <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                {trustPoints.map(point => (
                  <li key={point} className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-500">
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200/70">
                      <Check size={9} strokeWidth={3} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut', delay: 0.08 }}
            >
              <PreviewPanel />
            </motion.div>
          </div>
        </section>

        {/* Trust strip */}
        <section aria-label="Product principles" className="border-y border-slate-900/[0.06] bg-white/55">
          <div className="mx-auto grid w-full grid-cols-2 gap-y-6 px-4 py-7 sm:px-6 lg:grid-cols-4 lg:px-8 xl:px-12 2xl:px-16">
            {[
              { icon: Clock3, title: 'One tap', detail: 'Arrival and departure' },
              { icon: Coins, title: 'Append-only', detail: 'Earnings ledger' },
              { icon: MapPin, title: 'Foreground-only', detail: 'Location policy' },
              { icon: ShieldCheck, title: 'Role-scoped', detail: 'Workspace access' },
            ].map(item => (
              <div key={item.title} className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-50 to-indigo-100/70 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
                  <item.icon size={16} />
                </span>
                <div>
                  <p className="text-[12px] font-bold text-slate-900">{item.title}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
            <SectionHeading
              eyebrow="Built for small teams"
              title="Everything the day needs. Nothing it doesn’t."
              detail="Presence stays focused on the work that matters: who is here, what is planned, and what has been earned."
            />

            <div className="mt-10 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(feature => (
                <article
                  key={feature.title}
                  className="group relative overflow-hidden rounded-2xl border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/60 p-5 shadow-[0_1px_2px_rgba(19,23,46,.035),0_16px_34px_-30px_rgba(36,40,96,.35)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200/80 hover:shadow-[0_2px_4px_rgba(19,23,46,.04),0_22px_40px_-26px_rgba(79,70,229,.32)]"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/60 transition duration-200 group-hover:from-indigo-500 group-hover:to-indigo-700 group-hover:text-white group-hover:ring-indigo-500/40">
                    <feature.icon size={19} />
                  </span>
                  <h3 className="mt-4 text-[13.5px] font-bold tracking-tight text-slate-900">{feature.title}</h3>
                  <p className="mt-1.5 text-[11.5px] leading-5 text-slate-500">{feature.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Roles */}
        <section id="roles" className="scroll-mt-24 border-y border-slate-900/[0.05] bg-white/45 py-16 sm:py-20">
          <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
            <SectionHeading
              eyebrow="Two sides, one record"
              title="A workspace for the owner. A clear day for the team."
              detail="Everyone sees the part of the day they need — without spreadsheets, group chats, or guesswork."
            />

            <div className="mt-10 grid gap-4 lg:grid-cols-2">
              <article className="surface-solid overflow-hidden">
                <div className="flex items-center gap-3 border-b border-slate-900/[0.06] bg-gradient-to-r from-indigo-50/80 via-white to-transparent px-5 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-600/25 ring-1 ring-inset ring-white/15">
                    <Building2 size={18} />
                  </span>
                  <div>
                    <h3 className="text-[13.5px] font-bold text-slate-900">For owners</h3>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">Run the whole day from one place.</p>
                  </div>
                </div>
                <ul className="grid gap-2.5 p-5">
                  {ownerPoints.map(point => (
                    <li key={point} className="flex gap-2.5 text-[11.5px] leading-5 text-slate-600">
                      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200/70">
                        <Check size={9} strokeWidth={3} />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </article>

              <article className="surface-solid overflow-hidden">
                <div className="flex items-center gap-3 border-b border-slate-900/[0.06] bg-gradient-to-r from-teal-50/80 via-white to-transparent px-5 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-md shadow-teal-700/25 ring-1 ring-inset ring-white/15">
                    <Users size={18} />
                  </span>
                  <div>
                    <h3 className="text-[13.5px] font-bold text-slate-900">For employees</h3>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">Know where the day stands.</p>
                  </div>
                </div>
                <ul className="grid gap-2.5 p-5">
                  {employeePoints.map(point => (
                    <li key={point} className="flex gap-2.5 text-[11.5px] leading-5 text-slate-600">
                      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200/70">
                        <Check size={9} strokeWidth={3} />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
            <SectionHeading
              eyebrow="Up and running quickly"
              title="Three steps to a clearer working day."
              detail="No migration project, no new hardware. Set up the workspace, add your team, and start the day."
            />

            <div className="mt-10 grid items-center gap-10 lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)] lg:gap-12">
              <ol className="grid gap-3">
                {steps.map((step, index) => (
                  <li key={step.title} className="surface-solid flex gap-4 p-5 xl:p-6">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/70 font-display text-sm font-extrabold text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="text-[13px] font-bold text-slate-900">{step.title}</h3>
                      <p className="mt-1.5 max-w-xl text-[11.5px] leading-5 text-slate-500">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="relative overflow-hidden rounded-[24px] border border-white/80 bg-gradient-to-br from-indigo-50/90 via-white to-teal-50/70 p-6 shadow-premium sm:p-10">
                <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-200/35 blur-3xl" aria-hidden="true" />
                <div className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-teal-200/30 blur-3xl" aria-hidden="true" />
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(20,25,50,.03)_1px,transparent_1px),linear-gradient(90deg,rgba(20,25,50,.03)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" aria-hidden="true" />
                <div className="relative">
                  <PhonePreview />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-24 pb-16 sm:pb-20">
          <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
            <div className="mesh-ink relative overflow-hidden rounded-[24px] p-6 text-white shadow-float sm:p-10">
              <div className="pointer-events-none absolute -right-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-indigo-500/25 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-40 -left-32 h-[26rem] w-[26rem] rounded-full bg-sky-400/10 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_76%)]" aria-hidden="true" />

              <div className="relative grid gap-8 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-12">
                <div>
                  <span className="eyebrow inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-indigo-200">
                    <ShieldCheck size={11} /> Privacy &amp; security
                  </span>
                  <h2 className="mt-4 font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.05em] sm:text-4xl">
                    Designed around trust,<br />
                    <span className="bg-gradient-to-r from-indigo-200 via-indigo-300 to-sky-200 bg-clip-text text-transparent">not surveillance.</span>
                  </h2>
                  <p className="mt-4 max-w-md text-[12.5px] leading-6 text-slate-300/80">
                    Presence records the working day without watching everything in between. You get the context you need — and your team keeps their privacy.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <Link to="/privacy" className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-[11px] font-semibold text-slate-900 shadow-sm transition hover:bg-indigo-50">
                      <ShieldCheck size={15} /> Privacy Policy
                    </Link>
                    <Link to="/terms" className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-4 text-[11px] font-semibold text-white transition hover:bg-white/[0.12]">
                      Terms of Service <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </div>

                <div className="grid gap-2.5">
                  {securityPoints.map(point => (
                    <article key={point.title} className="glass-dark flex gap-3 rounded-xl p-4">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-400/25 to-indigo-500/10 text-indigo-200 ring-1 ring-inset ring-white/10">
                        <point.icon size={16} />
                      </span>
                      <div>
                        <h3 className="text-[12px] font-semibold text-white">{point.title}</h3>
                        <p className="mt-1 text-[10.5px] leading-5 text-slate-300/75">{point.detail}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 border-t border-slate-900/[0.05] bg-white/45 py-16 sm:py-20">
          <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,.72fr)_minmax(0,1.28fr)] lg:items-start lg:gap-14">
              <div className="lg:sticky lg:top-24">
                <SectionHeading
                  align="left"
                  eyebrow="Good questions"
                  title="What teams ask before they start."
                  detail="A few clear answers. For anything else, our support team is one message away."
                />

                <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-900/[0.07] bg-white/70 p-4">
                  <p className="text-[11px] text-slate-500">Still unsure? Ask us before you invite your team.</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <a href={supportMailto('Presence marketing question')} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-900/[0.08] bg-white px-2.5 text-[10.5px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700">
                      <Mail size={12} /> Email
                    </a>
                    <a href={supportWhatsappUrl('Hi Presence, I have a question about the product.')} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-[10.5px] font-semibold text-emerald-700 transition hover:bg-emerald-100">
                      <MessageCircle size={12} /> WhatsApp
                    </a>
                  </div>
                </div>

                <div className="mt-4 hidden overflow-hidden rounded-xl border border-slate-900/[0.07] bg-white lg:block">
                  <img
                    src="/brand/presence-branding.jpg"
                    alt="Presence — Be Present, Be Productive"
                    className="h-auto w-full object-contain"
                  />
                </div>
              </div>

              <div className="surface-solid divide-y divide-slate-900/[0.06] overflow-hidden">
                {faqs.map(item => (
                  <details key={item.question} className="group px-5 py-4 sm:px-6">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[12.5px] font-semibold text-slate-800 marker:hidden">
                      <span className="pr-2">{item.question}</span>
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500 transition group-open:rotate-180 group-open:bg-indigo-50 group-open:text-indigo-600">
                        <ChevronDown size={15} />
                      </span>
                    </summary>
                    <p className="mt-3 max-w-3xl pr-2 text-[11.5px] leading-6 text-slate-500">{item.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8 xl:px-12 2xl:px-16">
          <div className="relative overflow-hidden rounded-[24px] bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,.22),transparent_50%),linear-gradient(135deg,#5b54f0_0%,#4f46e5_45%,#4338ca_100%)] px-6 py-10 text-center text-white shadow-[0_30px_70px_-30px_rgba(67,56,202,.6)] sm:px-10 sm:py-14">
            <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full border border-white/10 shadow-[0_0_0_40px_rgba(255,255,255,.04),0_0_0_80px_rgba(255,255,255,.025)]" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-28 -right-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-100">
                <Sparkles size={11} /> Start today
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.05em] sm:text-4xl">
                Bring your working day into focus.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[12.5px] leading-6 text-indigo-100/85">
                Create an owner workspace in minutes, invite your team, and give everyone the same clear view of the day.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                <Link to="/auth?register=1" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 text-[12px] font-semibold text-indigo-800 shadow-sm transition hover:bg-indigo-50">
                  Create your workspace <ArrowRight size={15} />
                </Link>
                <Link to="/auth" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 text-[12px] font-semibold text-white transition hover:bg-white/[0.18]">
                  Sign in
                </Link>
              </div>
              <p className="mt-4 text-[10px] text-indigo-100/70">No passwords to remember · Employees join through their owner</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-900/[0.06] bg-white/60">
        <div className="mx-auto w-full px-4 py-10 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
          <div className="grid gap-8 md:grid-cols-[1.5fr_repeat(3,minmax(0,1fr))]">
            <div>
              <BrandBanner size="lg" />
              <p className="mt-3 max-w-xs text-[11px] leading-5 text-slate-500">
                {APP_TAGLINE} A focused attendance, scheduling, and earnings workspace for small teams.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={supportMailto()} className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-500 transition hover:text-indigo-700">
                  <Mail size={12} /> {SUPPORT_EMAIL}
                </a>
                <a href={supportWhatsappUrl()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-500 transition hover:text-emerald-700">
                  <MessageCircle size={12} /> WhatsApp
                </a>
              </div>
            </div>

            <FooterColumn
              title="Product"
              links={[
                { label: 'Features', href: '#features' },
                { label: 'For teams', href: '#roles' },
                { label: 'How it works', href: '#how-it-works' },
                { label: 'Privacy & security', href: '#security' },
              ]}
            />
            <FooterColumn
              title="Company"
              links={[
                { label: 'About', href: '/about', route: true },
                { label: 'Help & support', href: '/help', route: true },
                { label: 'FAQ', href: '#faq' },
              ]}
            />
            <FooterColumn
              title="Get started"
              links={[
                { label: 'Sign in', href: '/auth', route: true },
                { label: 'Create account', href: '/auth?register=1', route: true },
                { label: 'Privacy Policy', href: '/privacy', route: true },
                { label: 'Terms of Service', href: '/terms', route: true },
              ]}
            />
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-slate-900/[0.06] pt-5 text-[10px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
            <p className="flex items-center gap-2">
              <span>v{APP_VERSION}</span>
              <span className="h-1 w-1 rounded-full bg-slate-300" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Systems operational
              </span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ label: string; href: string; route?: boolean }>;
}) {
  return (
    <div>
      <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{title}</h3>
      <ul className="mt-3 grid gap-2">
        {links.map(link => (
          <li key={link.label}>
            {link.route ? (
              <Link to={link.href} className="text-[11px] font-medium text-slate-500 transition hover:text-indigo-700">
                {link.label}
              </Link>
            ) : (
              <a href={link.href} className="text-[11px] font-medium text-slate-500 transition hover:text-indigo-700">
                {link.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
