import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Coins,
  FileText,
  LifeBuoy,
  Mail,
  MessageCircle,
  RefreshCw,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_RELEASE_DATE,
  APP_TAGLINE,
  APP_VERSION,
  LEGAL_EFFECTIVE_DATE,
  SUPPORT_EMAIL,
  SUPPORT_RESPONSE_TIME,
  SUPPORT_WHATSAPP,
  supportMailto,
  supportWhatsappUrl,
} from '../../../app/appInfo';
import { Badge, Brand, SectionHeader } from '../Components';

export type InfoPageKey = 'about' | 'help' | 'privacy' | 'terms';
export type InfoNavigate = (page: InfoPageKey) => void;

export const infoSectionLabels = {
  about: 'About',
  help: 'Help & support',
  privacy: 'Privacy',
  terms: 'Terms',
} as const;

const publicPath: Record<InfoPageKey, string> = {
  about: '/about',
  help: '/help',
  privacy: '/privacy',
  terms: '/terms',
};

function InfoLink({
  page,
  onNavigate,
  className,
  children,
}: {
  page: InfoPageKey;
  onNavigate?: InfoNavigate;
  className: string;
  children: ReactNode;
}) {
  if (onNavigate) {
    return (
      <button type="button" onClick={() => onNavigate(page)} className={className}>
        {children}
      </button>
    );
  }
  return (
    <Link to={publicPath[page]} className={className}>
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */
const aboutFeatures = [
  {
    icon: Clock3,
    title: 'Attendance with context',
    detail: 'See who arrived, who departed, and where a shift stands without chasing messages.',
  },
  {
    icon: CalendarDays,
    title: 'Schedules that stay clear',
    detail: 'Reusable weekday shifts and dated assignments keep the working week understandable.',
  },
  {
    icon: Coins,
    title: 'Earnings you can trace',
    detail: 'Posted ledger entries give employees and owners the same financial record.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy by design',
    detail: 'Location is requested only for an arrival or departure event, never in the background.',
  },
];

const appDetails = [
  { label: 'Version', value: `v${APP_VERSION}` },
  { label: 'Release channel', value: 'Production' },
  { label: 'Platform', value: 'Web and installable PWA' },
  { label: 'Released', value: APP_RELEASE_DATE },
];

const releaseNotes = [
  'Owner workspace for employees, shifts, assignments, attendance, overtime, and posted earnings.',
  'Employee workspace for attendance records, upcoming shifts, earnings, and overtime.',
  'Role-scoped sign-in with Google and email verification, plus workspace onboarding.',
  'Installable app shell, offline-aware service worker, and privacy-first location policy.',
];

export function AboutContent({ onNavigate, installSlot }: { onNavigate?: InfoNavigate; installSlot?: ReactNode }) {
  return (
    <div className="grid gap-4">
      <section className="relative overflow-hidden rounded-[18px] bg-[radial-gradient(ellipse_at_90%_0%,rgba(129,140,248,.32),transparent_44%),radial-gradient(ellipse_at_0%_100%,rgba(56,189,248,.12),transparent_42%),linear-gradient(155deg,#171c38_0%,#0d1124_58%,#080b17_100%)] p-6 text-white shadow-float sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 left-1/4 h-60 w-60 rounded-full bg-sky-300/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" aria-hidden="true" />

        <div className="relative">
          <div className="flex flex-wrap items-end gap-3">
            <Brand light />
            <span className="mb-1 rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-white/70">v{APP_VERSION}</span>
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-200/70">{APP_TAGLINE}</p>
        </div>

        <div className="relative mt-8 max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.05em] sm:text-4xl">
            Built to make the working day <span className="bg-gradient-to-r from-indigo-200 via-indigo-300 to-sky-200 bg-clip-text text-transparent">visible.</span>
          </h2>
          <p className="mt-4 text-[12.5px] leading-6 text-slate-300/85">{APP_DESCRIPTION}</p>
        </div>

        <div className="relative mt-7 flex flex-wrap gap-2.5">
          <InfoLink page="help" onNavigate={onNavigate} className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-[11px] font-semibold text-slate-900 shadow-sm transition hover:bg-indigo-50">
            <LifeBuoy size={15} /> Get help
          </InfoLink>
        </div>
      </section>

      {installSlot}

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="What Presence helps with"
          description="A compact operating system for small teams and the people who run them."
          icon={<Sparkles size={17} />}
          actions={<Badge tone="brand">Focused by design</Badge>}
        />
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
          {aboutFeatures.map(feature => (
            <article key={feature.title} className="flex gap-3 rounded-xl border border-slate-900/[0.06] bg-gradient-to-b from-white to-slate-50/50 p-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-50 to-indigo-100/70 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
                <feature.icon size={16} />
              </span>
              <div>
                <h3 className="text-[12.5px] font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">{feature.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
        <section className="surface-solid overflow-hidden">
          <SectionHeader title="App details" description="Information about this build" icon={<Smartphone size={17} />} />
          <dl className="grid gap-3 p-4 sm:p-5">
            {appDetails.map(item => (
              <div key={item.label} className="flex items-center justify-between gap-3 border-b border-slate-900/[0.05] pb-3 last:border-0 last:pb-0">
                <dt className="text-[11px] text-slate-500">{item.label}</dt>
                <dd className="text-right text-[11.5px] font-semibold text-slate-800">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="surface-solid overflow-hidden">
          <SectionHeader title="What's new" description={`Highlights in v${APP_VERSION}`} icon={<RefreshCw size={17} />} actions={<Badge tone="success" dot>Current</Badge>} />
          <ul className="grid gap-2.5 p-4 sm:p-5">
            {releaseNotes.map(note => (
              <li key={note} className="flex gap-2.5 text-[11px] leading-5 text-slate-600">
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200/70">
                  <Check size={10} strokeWidth={3} />
                </span>
                {note}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader title="Explore Presence" description="Help, privacy, and the terms that apply to your workspace." icon={<FileText size={17} />} />
        <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
          {[
            { page: 'help' as const, icon: LifeBuoy, title: 'Help & support', detail: 'Answers to common questions and a route to a human.' },
            { page: 'privacy' as const, icon: ShieldCheck, title: 'Privacy Policy', detail: 'What we collect, why we collect it, and the choices you have.' },
            { page: 'terms' as const, icon: Scale, title: 'Terms of Service', detail: 'The rules for using Presence at work.' },
          ].map(item => (
            <InfoLink
              key={item.page}
              page={item.page}
              onNavigate={onNavigate}
              className="group flex min-h-[132px] flex-col rounded-xl border border-slate-900/[0.06] bg-gradient-to-b from-white to-slate-50/50 p-4 text-left transition hover:-translate-y-0.5 hover:border-indigo-200/80 hover:shadow-[0_14px_28px_-24px_rgba(79,70,229,.4)]"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/70 transition group-hover:from-indigo-50 group-hover:to-indigo-100/70 group-hover:text-indigo-600 group-hover:ring-indigo-200/70">
                <item.icon size={16} />
              </span>
              <strong className="mt-3 text-[12.5px] font-semibold text-slate-900">{item.title}</strong>
              <span className="mt-1 flex-1 text-[10.5px] leading-5 text-slate-500">{item.detail}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600">
                Open <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </InfoLink>
          ))}
        </div>
      </section>

      <p className="px-1 text-center text-[10px] leading-5 text-slate-400">
        © {new Date().getFullYear()} {APP_NAME}. Built for small teams who value a clear working day. Typography and icons are served from their respective providers.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Help & support                                                      */
/* ------------------------------------------------------------------ */
const helpCards = [
  {
    icon: Users,
    title: 'Account access',
    detail: 'Choose the correct role on the sign-in screen. If your workspace is missing, ask your organisation owner to invite or re-enable you.',
    action: { label: 'Back to sign in', href: '/auth' },
  },
  {
    icon: ShieldCheck,
    title: 'Privacy request',
    detail: 'Ask for access, correction, or deletion of your information. Your organisation owner may need to confirm employment records first.',
    action: { label: 'Start a request', href: supportMailto('Presence privacy request') },
  },
];

const faqs = [
  {
    question: 'How do I sign in?',
    answer: 'Choose Owner or Employee, then continue with Google or request a one-time email code. There are no passwords to remember. If the selected role has no workspace, sign out and choose the other role.',
  },
  {
    question: 'Why can I not see my workspace?',
    answer: 'A workspace is created when an owner completes onboarding. Employees are added by their organisation owner. If you signed in with a different email address, sign out and try the one your organisation uses.',
  },
  {
    question: 'How do I add or invite employees?',
    answer: 'Owners can add employee records from Workforce. Employee records are always created inside an organisation; employees cannot self-register into a workspace.',
  },
  {
    question: 'What does the location permission do?',
    answer: 'Presence asks for one foreground location fix when an arrival or departure is recorded. It does not collect background or periodic GPS. If permission is denied, the attendance action fails safely instead of guessing a location.',
  },
  {
    question: 'Where do my earnings come from?',
    answer: 'Earnings are posted to an append-only ledger by your organisation. If an amount looks wrong, contact your owner first; they can review the underlying shift or adjustment. Support can help with access issues but cannot change payroll decisions.',
  },
  {
    question: 'Can I install Presence on my phone?',
    answer: 'Yes. Open the site in a supported browser and use the browser menu to add it to your home screen. Presence then opens in its own window and keeps a lightweight offline app shell.',
  },
  {
    question: 'How do I report a security issue?',
    answer: `Email ${SUPPORT_EMAIL} with “Security” in the subject or message ${SUPPORT_WHATSAPP} on WhatsApp, and include enough detail to reproduce the issue. Please do not include passwords, one-time codes, or personal identity documents in the first message.`,
  },
];

export function HelpContent() {
  return (
    <div className="grid gap-5 sm:gap-6">
      <section className="surface-solid overflow-hidden">
        <div className="bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/40 px-5 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid h-13 w-13 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-600/30 sm:h-14 sm:w-14">
                <LifeBuoy size={24} />
              </span>
              <div className="min-w-0">
                <p className="eyebrow text-indigo-600">Support center</p>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Help &amp; support</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  We’re here to help. {SUPPORT_RESPONSE_TIME}. Use the buttons above or browse FAQs below.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:flex-col lg:items-stretch">
              <a
                href={supportWhatsappUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <MessageCircle size={18} /> WhatsApp us
              </a>
              <a
                href={supportMailto()}
                className="btn-primary h-11 justify-center px-5 text-sm"
              >
                <Mail size={18} /> Email support
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {helpCards.map(card => (
          <article key={card.title} className="surface-solid flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
              <card.icon size={18} />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">{card.title}</h3>
            <p className="mt-2 flex-1 text-[12px] leading-6 text-slate-600">{card.detail}</p>
            {card.action.href.startsWith('/') ? (
              <Link to={card.action.href} className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 transition hover:text-indigo-800">
                {card.action.label} <ArrowRight size={14} />
              </Link>
            ) : (
              <a
                href={card.action.href}
                target={card.action.href.startsWith('http') ? '_blank' : undefined}
                rel={card.action.href.startsWith('http') ? 'noreferrer' : undefined}
                className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 transition hover:text-indigo-800"
              >
                {card.action.label} <ArrowRight size={14} />
              </a>
            )}
          </article>
        ))}
      </div>

      <section className="surface-solid overflow-hidden">
        <SectionHeader title="Frequently asked questions" description="Short answers for the most common situations" icon={<FileText size={17} />} actions={<Badge tone="neutral">{faqs.length} answers</Badge>} />
        <div className="divide-y divide-slate-900/[0.06]">
          {faqs.map(item => (
            <details key={item.question} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-800 marker:hidden">
                <span className="pr-2">{item.question}</span>
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500 transition group-open:rotate-90 group-open:bg-indigo-50 group-open:text-indigo-600">
                  <ArrowRight size={15} />
                </span>
              </summary>
              <p className="mt-3 max-w-3xl pr-2 text-[13px] leading-6 text-slate-600">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_top_right,rgba(129,140,248,.25),transparent_55%),linear-gradient(150deg,#171c38,#0b0e1f)] p-6 text-white shadow-float sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-indigo-400/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-200/70">Need more help?</p>
            <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Reach us directly.</h3>
            <p className="mt-3 text-sm leading-6 text-slate-300/80">Include the page you were on and what went wrong. Never share a one-time code or password.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <a
              href={supportWhatsappUrl('Hi Presence, I need help with the app.')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300/30 bg-emerald-400/15 px-5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-400/25"
            >
              <MessageCircle size={18} /> {SUPPORT_WHATSAPP}
            </a>
            <a
              href={supportMailto('Presence support request')}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-indigo-50"
            >
              <Mail size={18} /> {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Legal documents                                                     */
/* ------------------------------------------------------------------ */
type LegalSection = { title: string; body: ReactNode };

function LegalDocument({ icon, title, summary, sections }: { icon: ReactNode; title: string; summary: string; sections: LegalSection[] }) {
  return (
    <div className="grid gap-4">
      <section className="surface-solid overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-5 sm:px-6">
          <div className="flex gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/70 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
              {icon}
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-950">{title}</h2>
              <p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500">{summary}</p>
            </div>
          </div>
          <Badge tone="neutral">Effective {LEGAL_EFFECTIVE_DATE}</Badge>
        </div>
      </section>

      <div className="grid gap-3">
        {sections.map((section, index) => (
          <section key={section.title} className="surface-solid p-5">
            <div className="flex items-baseline gap-2.5">
              <span className="text-[9px] font-bold tabular-nums text-indigo-400">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="text-[12.5px] font-bold tracking-tight text-slate-900">{section.title}</h3>
            </div>
            <div className="mt-2.5 space-y-2 pl-[26px] text-[11px] leading-6 text-slate-500">{section.body}</div>
          </section>
        ))}
      </div>

      <p className="px-1 text-center text-[10px] leading-5 text-slate-400">
        Questions about this document? Email <a href={supportMailto('Presence legal question')} className="font-semibold text-indigo-600 hover:text-indigo-800">{SUPPORT_EMAIL}</a>.
      </p>
    </div>
  );
}

export function PrivacyContent() {
  return (
    <LegalDocument
      icon={<ShieldCheck size={20} />}
      title="Privacy Policy"
      summary={`How ${APP_NAME} handles account, workplace, attendance, location, and image information.`}
      sections={[
        {
          title: 'Who this policy covers',
          body: (
            <>
              <p>This policy explains how Presence processes information when you use the web app or install it on a device. An organisation owner controls the workspace, employment records, schedules, and earnings data for their team. If you are an employee, your organisation is the primary controller of your workplace records; Presence processes them to provide the service.</p>
            </>
          ),
        },
        {
          title: 'Information we collect',
          body: (
            <ul className="grid gap-1.5">
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Account and profile details such as your name, email address, profile photo, role, and account status. Employee profiles may also include optional gender, which employees can update in their profile.</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Organisation and premises details supplied by the owner, including the workplace name, address, time zone, and location policy.</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Scheduling and attendance records: shift assignments, arrival and departure events, attendance status, worked minutes, and related notes.</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> One foreground location fix when an arrival or departure event is recorded, plus the distance check against the workplace. Presence does not collect background or periodic GPS.</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Session and security metadata such as device information, request logs, and authentication events needed to keep accounts safe.</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Images you upload, such as organisation logos and profile photos. If your organisation enables biometric verification, consent-based face data is handled separately under the workspace's biometric policy.</li>
            </ul>
          ),
        },
        {
          title: 'How we use information',
          body: (
            <p>We use information to sign you in, route you to the correct workspace, show schedules and attendance, maintain the earning ledger, provide support, prevent abuse, and meet legal and security obligations. We do not sell personal information, and we do not use attendance or location data for advertising.</p>
          ),
        },
        {
          title: 'Location and biometric choices',
          body: (
            <p>Location permission is requested only when an arrival or departure action needs it. You can deny it, but the attendance action may then fail safely. Biometric verification is optional and requires explicit consent where offered; withdrawing consent may limit features that depend on it. When enabled, face enrollment and attendance checks use the live camera on your device, ask you to blink to confirm liveness, and process the image on-device without storing camera photos or video. Your organisation owner controls whether biometric verification is enabled.</p>
          ),
        },
        {
          title: 'Sharing and service providers',
          body: (
            <p>We share information only as needed to run the service: with your organisation and its authorised owners, with infrastructure and image-hosting providers, with identity providers you choose for sign-in, and where required by law. Providers process information under contractual and security obligations. We do not sell data or share it with advertisers.</p>
          ),
        },
        {
          title: 'Retention',
          body: (
            <p>We keep records for as long as your organisation uses Presence and for the period needed to meet legal, tax, payroll, security, and audit obligations. Attendance and financial records may be retained after an account is deactivated because they are part of the organisation's employment history. When data is no longer needed, we delete or de-identify it.</p>
          ),
        },
        {
          title: 'Security',
          body: (
            <p>Presence uses short-lived access tokens, rotating refresh cookies, tenant-scoped authorisation, encrypted transport, and access controls. No system is completely secure, but we work to protect information and to limit access to the people and systems that need it. Tell us promptly if you believe an account or workspace has been compromised.</p>
          ),
        },
        {
          title: 'Your choices and rights',
          body: (
            <p>Depending on where you live, you may request access, correction, deletion, or a portable copy of your information, or object to certain processing. Contact your organisation owner first for employment records, then email <a href={supportMailto('Presence privacy request')} className="font-semibold text-indigo-600 hover:text-indigo-800">{SUPPORT_EMAIL}</a>. We may need to verify your identity and consult your organisation before fulfilling a request.</p>
          ),
        },
        {
          title: 'Cookies and local storage',
          body: (
            <p>Presence uses strictly necessary cookies for secure session refresh and may use browser storage for app preferences and cached assets. We do not use advertising cookies. Blocking essential cookies can prevent sign-in and session restoration from working.</p>
          ),
        },
        {
          title: 'Children and changes',
          body: (
            <p>Presence is a workplace tool and is not intended for children. We may update this policy as the service changes. Material updates will be reflected by the effective date and, where appropriate, an in-app notice.</p>
          ),
        },
      ]}
    />
  );
}

export function TermsContent() {
  return (
    <LegalDocument
      icon={<Scale size={20} />}
      title="Terms of Service"
      summary={`The rules that apply when an organisation or employee uses ${APP_NAME}.`}
      sections={[
        {
          title: 'Acceptance',
          body: (
            <p>By accessing or using Presence, you agree to these terms. If you use Presence for an organisation, you confirm that you have authority to accept these terms for that organisation. If you do not agree, do not use the service.</p>
          ),
        },
        {
          title: 'Accounts and eligibility',
          body: (
            <p>You must use accurate account information and keep access to your email and device secure. Do not share one-time codes, impersonate another person, or create accounts without permission. Presence uses passwordless sign-in and may limit or revoke access to protect a workspace.</p>
          ),
        },
        {
          title: 'Organisation responsibilities',
          body: (
            <p>An organisation owner is responsible for the workspace, premises, employee records, schedules, attendance decisions, overtime, earning entries, and any payroll decisions. Owners must have a lawful basis to collect and share employee information and must give any notices or obtain any consents required in their jurisdiction.</p>
          ),
        },
        {
          title: 'Acceptable use',
          body: (
            <ul className="grid gap-1.5">
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Do not attempt to access another organisation's data, bypass role restrictions, or probe the service for vulnerabilities without written permission.</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Do not upload malicious code, unlawful content, or images you do not have the right to use.</li>
              <li className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-400" /> Do not use Presence to harass, discriminate, or make decisions that violate employment law.</li>
            </ul>
          ),
        },
        {
          title: 'Attendance, location, and verification',
          body: (
            <p>Attendance features depend on device permissions and network availability. Location is requested only for an arrival or departure event. A failed permission, weak signal, or unavailable backend may prevent an attendance action; Presence does not guarantee that a clock-in will succeed offline or from every device. Biometric features, where enabled, require consent and may be limited by device support.</p>
          ),
        },
        {
          title: 'Earnings and payroll',
          body: (
            <p>The earning ledger is a recordkeeping tool. Presence does not employ your team, set wages, act as a bank, or guarantee that an amount complies with minimum wage, tax, or labour law. Owners are responsible for the accuracy of entries, deductions, payments, and statutory obligations. Employees should raise payroll questions with their organisation owner.</p>
          ),
        },
        {
          title: 'Service availability and changes',
          body: (
            <p>We work to keep Presence available and secure, but the service may be interrupted for maintenance, security, or reasons outside our control. Features may change over time. We may suspend access to protect the service or comply with law, and we will make reasonable efforts to explain material changes.</p>
          ),
        },
        {
          title: 'Intellectual property',
          body: (
            <p>Presence and its branding, software, and documentation remain owned by their respective rights holders. You receive a limited, non-transferable right to use the service for your organisation's internal workplace administration. Your organisation retains ownership of its employee, schedule, attendance, and earning data.</p>
          ),
        },
        {
          title: 'Disclaimers and liability',
          body: (
            <p>The service is provided on an “as available” basis to the extent permitted by law. To the maximum extent permitted, Presence is not liable for indirect, incidental, or consequential losses, loss of profit, or decisions made from inaccurate data entered by an organisation. Nothing in these terms excludes liability that cannot lawfully be excluded.</p>
          ),
        },
        {
          title: 'Termination and governing terms',
          body: (
            <p>You may stop using Presence at any time. We may suspend or terminate access for material breach, security risk, or legal necessity. Records may be retained as described in the Privacy Policy. These terms are governed by the laws applicable to the service provider, without regard to conflict-of-law rules. If a provision is unenforceable, the remainder stays in effect.</p>
          ),
        },
        {
          title: 'Contact',
          body: (
            <p>Questions about these terms can be sent to <a href={supportMailto('Presence terms question')} className="font-semibold text-indigo-600 hover:text-indigo-800">{SUPPORT_EMAIL}</a>. We may update these terms and will post the revised version with a new effective date.</p>
          ),
        },
      ]}
    />
  );
}
