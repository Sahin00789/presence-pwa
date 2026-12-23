import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Crosshair,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';
import { Brand, Field } from '../../shared/Components';
import { PremisesLocationDialog, type PremisesLocation } from '../../shared/dialogs/PremisesLocationDialog';
import { GoogleSignInButton } from '../../auth/screens/GoogleSignInButton';
import type { User } from '../../../app/types';
import type { SignInRole } from '../../auth/screens/SignIn';

type WorkspaceDraft = {
  organisationName: string;
  premisesName: string;
  address: string;
  allowedRadiusMeters: string;
  timezone: string;
  location: PremisesLocation | null;
};

type Props = {
  phase: 'auth' | 'workspace';
  user: User | null;
  busy: boolean;
  error: string;
  onRequestOtp: (email: string) => Promise<string | undefined>;
  onVerifyOtp: (email: string, code: string, name?: string, role?: SignInRole, intent?: 'SIGN_IN' | 'REGISTER_OWNER') => Promise<void>;
  onGoogle: (credential: string, role?: SignInRole, intent?: 'SIGN_IN' | 'REGISTER_OWNER') => void | Promise<void>;
  onCreate: (data: { organisationName: string; premisesName: string; address: string; latitude: number; longitude: number; allowedRadiusMeters: number; timezone: string }) => Promise<{ organisation: { name: string }; premises: { name: string } }>;
  onEnter: () => void;
  onBackToSignIn: () => void;
  onLogout: () => void;
};

const allSteps = [
  { key: 'account', label: 'Account', icon: UserRound },
  { key: 'verify', label: 'Verify', icon: Mail },
  { key: 'organisation', label: 'Organisation', icon: Building2 },
  { key: 'premises', label: 'Premises', icon: MapPin },
  { key: 'review', label: 'Review', icon: ShieldCheck },
  { key: 'success', label: 'Success', icon: CheckCircle2 },
] as const;

type StepKey = (typeof allSteps)[number]['key'];

export function WorkspaceSetup({ phase, user, busy, error, onRequestOtp, onVerifyOtp, onGoogle, onCreate, onEnter, onBackToSignIn, onLogout }: Props) {
  const [authStep, setAuthStep] = useState<'account' | 'verify'>('account');
  const [workspaceStep, setWorkspaceStep] = useState<'organisation' | 'premises' | 'review' | 'success'>('organisation');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string>();
  const [localError, setLocalError] = useState('');
  const [draft, setDraft] = useState<WorkspaceDraft>({
    organisationName: '',
    premisesName: '',
    address: '',
    allowedRadiusMeters: '100',
    timezone: 'Asia/Kolkata',
    location: null,
  });
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [createdName, setCreatedName] = useState('');

  const step: StepKey = phase === 'auth' ? authStep : workspaceStep;
  const stepIndex = allSteps.findIndex(s => s.key === step);
  const field = 'field-shell h-11 w-full rounded-xl px-3.5 text-sm text-slate-800 outline-none placeholder:text-slate-400';
  const canGoPremises = draft.organisationName.trim().length >= 2;
  const canReview = canGoPremises && draft.premisesName.trim().length >= 2 && draft.address.trim().length >= 3 && draft.location !== null && Number(draft.allowedRadiusMeters) >= 5;

  const reviewItems = useMemo(() => ([
    { label: 'Owner', value: user?.name || name.trim() || user?.email || email, hint: user?.email || email },
    { label: 'Organisation', value: draft.organisationName.trim() || '—' },
    { label: 'Premises', value: draft.premisesName.trim() || '—' },
    { label: 'Address', value: draft.address.trim() || '—' },
    { label: 'GPS location', value: draft.location ? `${draft.location.latitude.toFixed(6)}, ${draft.location.longitude.toFixed(6)}` : 'Not captured', hint: draft.location?.source === 'map' ? 'Selected from map link' : draft.location ? 'Captured by GPS' : undefined },
    { label: 'Workplace radius', value: `${draft.allowedRadiusMeters || '100'} m` },
    { label: 'Time zone', value: draft.timezone },
  ]), [draft, user, name, email]);

  function err(message: unknown, fallback: string) {
    setLocalError(message instanceof Error ? message.message : fallback);
  }

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    setLocalError('');
    try {
      const generated = await onRequestOtp(email.trim());
      setDevCode(generated);
      setAuthStep('verify');
    } catch (e) { err(e, 'Could not send the verification code.'); }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setLocalError('');
    try {
      await onVerifyOtp(email.trim(), code, name.trim(), 'OWNER', 'REGISTER_OWNER');
      // App will switch phase to "workspace" after session loads; keep local state.
    } catch (e) { err(e, 'Could not verify the code.'); }
  }

  async function googleRegister(credential: string) {
    setLocalError('');
    try {
      await onGoogle(credential, 'OWNER', 'REGISTER_OWNER');
    } catch (e) { err(e, 'Could not continue with Google.'); }
  }

  function submitOrganisation(event: FormEvent) {
    event.preventDefault();
    if (!canGoPremises) { setLocalError('Enter an organisation name (at least 2 characters).'); return; }
    setLocalError(''); setWorkspaceStep('premises');
  }

  function submitPremises(event: FormEvent) {
    event.preventDefault();
    if (!draft.location) { setLocalError('Capture the premises GPS location before continuing.'); setLocationDialogOpen(true); return; }
    if (!canReview) { setLocalError('Complete all premises details before reviewing.'); return; }
    setLocalError(''); setWorkspaceStep('review');
  }

  async function createWorkspace() {
    if (!draft.location) return;
    setLocalError('');
    try {
      const result = await onCreate({
        organisationName: draft.organisationName.trim(),
        premisesName: draft.premisesName.trim(),
        address: draft.address.trim(),
        latitude: draft.location.latitude,
        longitude: draft.location.longitude,
        allowedRadiusMeters: Number(draft.allowedRadiusMeters),
        timezone: draft.timezone,
      });
      setCreatedName(result.organisation?.name ?? draft.organisationName.trim());
      setWorkspaceStep('success');
    } catch (e) { err(e, 'Could not create the workspace.'); }
  }

  const visibleError = localError || error;
  const title =
    step === 'account' ? 'Create your owner account' :
    step === 'verify' ? 'Verify your email' :
    step === 'organisation' ? 'Tell us about your organisation' :
    step === 'premises' ? 'Set up your workplace premises' :
    step === 'review' ? 'Review and create your workspace' :
    'Your workspace is ready';
  const detail =
    step === 'account' ? 'Start with your owner account. Then you’ll add organisation and premises details.' :
    step === 'verify' ? `Enter the 6-digit code sent to ${email}.` :
    step === 'organisation' ? 'This is the name your team will see in Presence.' :
    step === 'premises' ? 'Attendance location is checked against this premises and radius.' :
    step === 'review' ? 'Confirm the details below. You can go back and edit anything before creating the workspace.' :
    `Welcome to Presence${createdName ? `, ${createdName}` : ''}. Your owner workspace has been created.`;

  return (
    <div className="grid min-h-screen bg-white font-sans lg:grid-cols-[.92fr_1.08fr]">
      <aside className="mesh-ink relative hidden flex-col overflow-hidden p-14 text-white lg:flex">
        <div className="pointer-events-none absolute -right-28 -top-28 h-[26rem] w-[26rem] rounded-full bg-indigo-500/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-[30rem] w-[30rem] rounded-full border border-white/[0.06] shadow-[0_0_0_48px_rgba(255,255,255,0.03)]" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" aria-hidden="true" />
        <div className="relative z-10"><Brand light /></div>
        <div className="relative z-10 my-auto max-w-md">
          <h1 className="font-display text-6xl font-extrabold leading-[1.06] tracking-[-0.055em]">
            Make room
            <br />
            for good work.
          </h1>
          <div className="mt-9 grid gap-2.5">
            {[
              { icon: UserRound, label: 'Owner account', done: stepIndex > 1 },
              { icon: Building2, label: 'Organisation details', done: stepIndex > 2 },
              { icon: MapPin, label: 'Premises & GPS reference', done: stepIndex > 3 },
              { icon: CheckCircle2, label: 'Workspace ready', done: step === 'success' },
            ].map((item, index) => (
              <div key={item.label} className="flex items-center gap-3 rounded-xl border border-white/10 bg-gradient-to-r from-white/[0.07] to-white/[0.035] px-4 py-3">
                <span className={`grid h-8 w-8 place-items-center rounded-lg text-[11px] font-bold ring-1 ring-inset ring-white/10 ${item.done ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/10 text-white/50'}`}>
                  {item.done ? <Check size={15} /> : index + 1}
                </span>
                <span className="text-[12px] font-medium text-white/85">{item.label}</span>
                {item.done && <span className="ml-auto text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-300">Done</span>}
              </div>
            ))}
          </div>
          <div className="mt-8 flex items-center gap-3 text-[11px] text-indigo-100/70">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><ShieldCheck size={14} /></span>
            {user?.email || email || 'Owner registration'}
          </div>
        </div>
        <div className="relative z-10 flex items-center justify-between text-[10px] text-indigo-200/60">
          <span>Owner registration</span>
          <span>Step {Math.min(stepIndex + 1, 6)} of 6</span>
        </div>
      </aside>

      <main className="grid min-h-screen place-items-start px-4 py-8 sm:px-6 md:place-items-center md:py-10">
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Brand />
            <span className="rounded-md bg-slate-100 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500 ring-1 ring-inset ring-slate-900/[0.04]">Step {Math.min(stepIndex + 1, 6)} of 6</span>
          </div>

          <div className="rounded-[18px] border border-white/90 bg-gradient-to-b from-white/97 to-white/90 p-6 shadow-[0_1px_2px_rgba(19,23,46,.04),0_34px_80px_-44px_rgba(36,40,96,.45)] backdrop-blur-xl sm:p-8">
            <div className="overflow-x-auto pb-1">
              <ol className="flex min-w-[520px] items-start">
                {allSteps.map((s, i) => {
                  const active = s.key === step;
                  const done = i < stepIndex;
                  const last = i === allSteps.length - 1;
                  return (
                    <li key={s.key} className="flex min-w-0 flex-1 items-start">
                      <div className="flex w-full min-w-0 flex-col items-center text-center">
                        <span className={`grid h-9 w-9 place-items-center rounded-full border-2 transition sm:h-10 sm:w-10 ${done ? 'border-emerald-500 bg-emerald-500 text-white' : active ? 'border-indigo-600 bg-indigo-600 text-white shadow-[0_0_0_4px_rgba(79,70,229,0.12)]' : 'border-slate-200 bg-white text-slate-400'}`}>
                          {done ? <Check size={15} strokeWidth={2.5} /> : <s.icon size={15} />}
                        </span>
                        <span className={`mt-2 text-[10px] font-semibold leading-4 sm:text-[11px] ${active ? 'text-indigo-700' : done ? 'text-emerald-700' : 'text-slate-400'}`}>{s.label}</span>
                      </div>
                      {!last && (
                        <div className="mt-[18px] flex flex-1 items-center px-1 sm:mt-5 sm:px-2" aria-hidden="true">
                          <div className={`h-0.5 flex-1 rounded-full ${done ? 'bg-emerald-400' : active ? 'bg-indigo-300' : 'bg-slate-200'}`} />
                          <ArrowRight size={14} className={`-ml-1 shrink-0 ${done ? 'text-emerald-400' : active ? 'text-indigo-300' : 'text-slate-300'}`} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mt-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">Owner registration</p>
              <h2 className="mt-2 font-display text-[28px] font-extrabold tracking-[-0.04em] text-slate-950">{title}</h2>
              <p className="mt-2 text-[12px] leading-5 text-slate-500">{detail}</p>
            </div>

            {visibleError && step !== 'success' && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] leading-5 text-rose-700" role="alert">{visibleError}</div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={step} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.18 }}>
                {step === 'account' && (
                  <div className="mt-6">
                    <div className="mx-auto max-w-xl">
                      <div className="rounded-2xl border border-slate-900/[0.06] bg-slate-50/40 p-5 sm:p-6">
                        <form onSubmit={sendCode} className="grid gap-4">
                          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
                            Full name
                            <input required maxLength={180} autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" className="field-shell h-11 w-full rounded-xl px-3.5 text-sm font-normal text-slate-900 outline-none placeholder:text-slate-400" />
                          </label>
                          <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
                            Work email
                            <span className="field-shell flex h-11 items-center gap-2.5 rounded-xl px-3">
                              <Mail size={15} className="text-slate-400" />
                              <input required type="email" autoComplete="email" maxLength={320} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" className="h-full min-w-0 flex-1 bg-transparent text-sm font-normal text-slate-900 outline-none placeholder:text-slate-400" />
                            </span>
                          </label>
                          <button disabled={busy} className="btn-primary h-11 w-full text-sm">Continue with email {!busy && <ArrowRight size={16} />}</button>
                        </form>

                        <div className="my-5 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                          <span className="h-px flex-1 bg-slate-900/[0.06]" />Or sign up with Google<span className="h-px flex-1 bg-slate-900/[0.06]" />
                        </div>
                        <GoogleSignInButton onCredential={credential => { setLocalError(''); void googleRegister(credential); }} />
                      </div>

                      <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-3">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-indigo-600 ring-1 ring-inset ring-indigo-100"><ShieldCheck size={14} /></span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-slate-800">Owner registration only</p>
                            <p className="mt-1 text-[10px] leading-5 text-slate-500">After verification, you’ll set up your organisation and premises in the next steps. Employees are added by the owner and should use Sign in.</p>
                          </div>
                        </div>
                      </div>

                      <button type="button" onClick={onBackToSignIn} className="mt-5 inline-flex items-center gap-2 text-[11px] font-semibold text-slate-500 transition hover:text-indigo-700"><ArrowLeft size={14} /> Back to sign in</button>
                    </div>
                  </div>
                )}

                {step === 'verify' && (
                  <form onSubmit={verifyCode} className="mx-auto mt-6 max-w-md">
                    <button type="button" onClick={() => { setAuthStep('account'); setCode(''); setDevCode(undefined); setLocalError(''); }} className="mb-5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 transition hover:text-indigo-700"><ArrowLeft size={14} /> Edit account details</button>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] text-slate-600">
                      <div className="font-semibold text-slate-800">{name || 'Owner account'}</div>
                      <div className="mt-0.5">Code sent to <strong className="font-semibold text-slate-800">{email}</strong></div>
                    </div>
                    <label htmlFor="register-otp" className="mb-2 mt-5 block text-[11px] font-semibold text-slate-600">Six-digit code</label>
                    <input id="register-otp" autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" className="field-shell h-16 w-full rounded-2xl px-4 text-center font-mono text-2xl font-semibold tracking-[0.45em] text-slate-900 outline-none placeholder:text-slate-300" />
                    {devCode && (
                      <button type="button" onClick={() => setCode(devCode)} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100">
                        <Check size={15} /> Tap to fill development code <span className="font-mono tracking-widest">{devCode}</span>
                      </button>
                    )}
                    <button disabled={busy || code.length !== 6} className="btn-primary mt-4 h-11 w-full text-sm">{busy ? 'Verifying…' : 'Verify and continue'} {!busy && <ArrowRight size={16} />}</button>
                    <p className="mt-3 text-center text-[10px] leading-5 text-slate-400">After verification, you’ll continue to organisation setup in this same wizard.</p>
                  </form>
                )}

                {step === 'organisation' && (
                  <form className="mt-6 space-y-4" onSubmit={submitOrganisation}>
                    <Field label="Organisation name" name="organisationName" value={draft.organisationName} onChange={e => setDraft(d => ({ ...d, organisationName: e.target.value }))} placeholder="e.g. Northstar Studio" required className={field} />
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-[11px] leading-5 text-indigo-900/75">
                      You’re registering as the owner for this workspace. Employees will be added by you after setup.
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button type="button" onClick={onLogout} className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-400 transition hover:text-indigo-600"><LogOut size={14} /> Sign out</button>
                      <button type="submit" className="btn-primary h-11 px-5 text-sm">Continue <ArrowRight size={15} /></button>
                    </div>
                  </form>
                )}

                {step === 'premises' && (
                  <form className="mt-6 space-y-4" onSubmit={submitPremises}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Premises name" name="premisesName" value={draft.premisesName} onChange={e => setDraft(d => ({ ...d, premisesName: e.target.value }))} placeholder="e.g. Downtown store" required className={field} />
                      <Field label="Workplace radius (m)" name="allowedRadiusMeters" type="number" min="5" max="10000" step="1" value={draft.allowedRadiusMeters} onChange={e => setDraft(d => ({ ...d, allowedRadiusMeters: e.target.value }))} required className={field} />
                    </div>
                    <Field label="Workplace address" name="address" value={draft.address} onChange={e => setDraft(d => ({ ...d, address: e.target.value }))} placeholder="Street, city, postal code" required className={field} />
                    <section className={`rounded-xl border p-4 transition ${draft.location ? 'border-emerald-200 bg-gradient-to-b from-emerald-50/70 to-emerald-50/30' : 'border-slate-900/[0.07] bg-gradient-to-b from-slate-50/90 to-slate-50/50'}`} aria-label="Premises GPS location">
                      <div className="flex items-start gap-3">
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ring-1 ring-inset ${draft.location ? 'bg-emerald-100 text-emerald-700 ring-emerald-200/70' : 'bg-white text-indigo-600 shadow-sm ring-slate-900/[0.05]'}`}>
                          {draft.location ? <ShieldCheck size={18} /> : <MapPin size={18} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-slate-900">Premises location</h3>
                          <p className="mt-1 text-[11px] leading-5 text-slate-500">{draft.location?.source === 'map' ? 'Selected from a Google Maps link; GPS accuracy was not verified.' : 'Capture GPS coordinates at the workplace. Manual coordinate entry is disabled.'}</p>
                          {draft.location ? (
                            <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                              <div className="rounded-lg bg-white/80 px-3 py-2 ring-1 ring-emerald-100"><span className="block text-[8px] font-bold uppercase tracking-wide text-slate-400">Latitude</span><span className="mt-1 block font-mono font-semibold text-slate-700">{draft.location.latitude.toFixed(6)}</span></div>
                              <div className="rounded-lg bg-white/80 px-3 py-2 ring-1 ring-emerald-100"><span className="block text-[8px] font-bold uppercase tracking-wide text-slate-400">Longitude</span><span className="mt-1 block font-mono font-semibold text-slate-700">{draft.location.longitude.toFixed(6)}</span></div>
                            </div>
                          ) : (
                            <p className="mt-2 text-[10px] font-medium text-amber-700">Location capture is required before continuing.</p>
                          )}
                        </div>
                      </div>
                      <button type="button" onClick={() => setLocationDialogOpen(true)} className={`mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[11px] font-semibold transition ${draft.location ? 'border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50' : 'btn-primary'}`}>
                        <Crosshair size={15} /> {draft.location ? 'Update GPS location' : 'Capture premises location'}
                      </button>
                    </section>
                    <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
                      Time zone
                      <select className={field} name="timezone" value={draft.timezone} onChange={e => setDraft(d => ({ ...d, timezone: e.target.value }))}>
                        <option value="Asia/Kolkata">Asia/Kolkata</option>
                        <option value="Asia/Dubai">Asia/Dubai</option>
                        <option value="Europe/London">Europe/London</option>
                        <option value="America/New_York">America/New_York</option>
                        <option value="Asia/Singapore">Asia/Singapore</option>
                        <option value="Australia/Sydney">Australia/Sydney</option>
                      </select>
                    </label>
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button type="button" onClick={() => { setLocalError(''); setWorkspaceStep('organisation'); }} className="btn-ghost h-11 px-4 text-sm"><ArrowLeft size={15} /> Back</button>
                      <button type="submit" className="btn-primary h-11 px-5 text-sm">Review <ArrowRight size={15} /></button>
                    </div>
                  </form>
                )}

                {step === 'review' && (
                  <div className="mt-6">
                    <div className="overflow-hidden rounded-xl border border-slate-900/[0.07] bg-white">
                      <dl className="divide-y divide-slate-900/[0.06]">
                        {reviewItems.map(item => (
                          <div key={item.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-start sm:gap-4">
                            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{item.label}</dt>
                            <dd className="min-w-0 text-[12px] font-medium text-slate-800"><span className="break-words">{item.value}</span>{item.hint && <span className="mt-0.5 block text-[10px] font-normal text-slate-400">{item.hint}</span>}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <p className="mt-4 text-[10px] leading-5 text-slate-400">By creating this workspace, you confirm these details are correct. You can update organisation and premises settings later.</p>
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <button type="button" onClick={() => { setLocalError(''); setWorkspaceStep('premises'); }} className="btn-ghost h-11 px-4 text-sm"><ArrowLeft size={15} /> Back</button>
                      <button type="button" onClick={() => void createWorkspace()} disabled={busy || !canReview} className="btn-primary h-11 px-5 text-sm">{busy ? 'Creating workspace…' : 'Create workspace'} {!busy && <ArrowRight size={15} />}</button>
                    </div>
                  </div>
                )}

                {step === 'success' && (
                  <div className="mt-6">
                    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 text-center">
                      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/25"><CheckCircle2 size={28} /></span>
                      <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.03em] text-slate-950">Workspace created</h3>
                      <p className="mx-auto mt-2 max-w-md text-[12px] leading-6 text-slate-500"><strong className="font-semibold text-slate-700">{createdName || draft.organisationName}</strong> is ready. Next, add employees and assign shifts from your owner dashboard.</p>
                    </div>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-900/[0.07] bg-slate-50/70 p-4"><div className="flex items-center gap-2 text-[11px] font-semibold text-slate-800"><Users size={14} className="text-indigo-600" /> Add your team</div><p className="mt-1 text-[10px] leading-5 text-slate-500">Create employee records so they can sign in.</p></div>
                      <div className="rounded-xl border border-slate-900/[0.07] bg-slate-50/70 p-4"><div className="flex items-center gap-2 text-[11px] font-semibold text-slate-800"><Sparkles size={14} className="text-indigo-600" /> Assign shifts</div><p className="mt-1 text-[10px] leading-5 text-slate-500">Set schedules and start tracking attendance.</p></div>
                    </div>
                    <button type="button" onClick={onEnter} disabled={busy} className="btn-primary mt-6 h-12 w-full text-sm">{busy ? 'Opening dashboard…' : 'Go to owner dashboard'} {!busy && <ArrowRight size={16} />}</button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      {locationDialogOpen && (
        <PremisesLocationDialog
          address={draft.address}
          existingLocation={draft.location ? { latitude: draft.location.latitude, longitude: draft.location.longitude } : null}
          allowMapLink
          onClose={() => setLocationDialogOpen(false)}
          onCapture={location => { setDraft(d => ({ ...d, location })); setLocalError(''); }}
        />
      )}
    </div>
  );
}
