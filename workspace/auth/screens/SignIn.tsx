import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Coins,
  LoaderCircle,
  Mail,
  ShieldCheck,
  UserRoundPlus,
  Users,
} from 'lucide-react';
import { Brand } from '../../shared/Components';
import { GoogleSignInButton } from './GoogleSignInButton';

import { APP_VERSION } from '../../../app/appInfo';

export type SignInRole = 'OWNER' | 'EMPLOYEE';
type Props = {
  busy: boolean;
  role: SignInRole;
  onRoleChange: (role: SignInRole) => void;
  onGoogle: (credential: string, role?: SignInRole, intent?: 'SIGN_IN' | 'REGISTER_OWNER') => void | Promise<void>;
  onRequestOtp: (email: string) => Promise<string | undefined>;
  onVerifyOtp: (email: string, code: string, name?: string, role?: SignInRole, intent?: 'SIGN_IN' | 'REGISTER_OWNER') => Promise<void>;
  onStartRegister: () => void;
};

const features = [
  { icon: Clock3, title: 'Live attendance', detail: 'Arrivals and departures, captured in one tap.' },
  { icon: CalendarDays, title: 'Thoughtful schedules', detail: 'Reusable shifts with dated assignments.' },
  { icon: Coins, title: 'Clear earnings', detail: 'An append-only ledger you can trust.' },
];

export function SignIn({ busy, role, onRoleChange, onGoogle, onRequestOtp, onVerifyOtp, onStartRegister }: Props) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState('');
  const clientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const generated = await onRequestOtp(email.trim());
      setDevCode(generated);
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the sign-in code.');
    }
  }
  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await onVerifyOtp(email.trim(), code, undefined, role, 'SIGN_IN');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify the sign-in code.');
    }
  }

  const resetStep = () => {
    setStep('email');
    setCode('');
    setDevCode(undefined);
    setError('');
  };

  return (
    <div className="app-canvas grid min-h-screen font-sans lg:grid-cols-[1.08fr_.92fr]">
      {/* Brand story */}
      <motion.aside
        initial={{ opacity: 0, x: -18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="mesh-ink relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col xl:p-16"
      >
        <div className="pointer-events-none absolute -right-32 -top-24 h-[30rem] w-[30rem] rounded-full bg-indigo-500/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-60 -left-48 h-[38rem] w-[38rem] rounded-full border border-white/[0.06] shadow-[0_0_0_48px_rgba(255,255,255,0.03),0_0_0_96px_rgba(255,255,255,0.02)]" aria-hidden="true" />
        <div className="pointer-events-none absolute right-16 top-1/2 h-40 w-40 animate-float rounded-[20px] border border-white/10 bg-white/[0.03] backdrop-blur-xl" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" aria-hidden="true" />

        <div className="relative z-10">
          <Brand light />
        </div>

        <div className="relative z-10 my-auto max-w-lg">
          <h1 className="font-display text-6xl font-extrabold leading-[1.02] tracking-[-0.055em] xl:text-7xl">
            Be present,
            <br />
            <span className="bg-gradient-to-r from-indigo-200 via-indigo-300 to-indigo-100 bg-clip-text text-transparent">be productive.</span>
          </h1>
          <div className="mt-8 grid gap-2.5">
            {features.map(feature => (
              <div key={feature.title} className="glass-dark flex items-center gap-3 rounded-xl px-4 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-400/25 to-indigo-500/10 text-indigo-200 ring-1 ring-inset ring-white/10">
                  <feature.icon size={16} />
                </span>
                <div>
                  <p className="text-[11.5px] font-semibold text-white">{feature.title}</p>
                  <p className="mt-0.5 text-[10.5px] text-slate-400">{feature.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-3 text-[11px] text-slate-400">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.06]">
              <ShieldCheck size={16} className="text-emerald-300" />
            </span>
            Passwordless, organisation-scoped access
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-500">
          <span>© {new Date().getFullYear()} Presence</span>
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Systems operational</span>
        </div>
      </motion.aside>

      {/* Auth panel */}
      <motion.main
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut', delay: 0.08 }}
        className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-8 lg:px-10 xl:px-14"
      >
        <div className="pointer-events-none absolute -right-28 top-1/4 hidden h-[28rem] w-[28rem] rounded-full bg-indigo-300/15 blur-3xl lg:block" aria-hidden="true" />
        <div className="relative w-full max-w-[460px]">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="min-w-0 lg:hidden">
              <Brand />
            </div>
            <Link
              to="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-1 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-white/70 hover:text-indigo-700"
            >
              <ArrowLeft size={14} />
              Back to home
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.12 }}
            className="rounded-[18px] border border-white/90 bg-gradient-to-b from-white/97 to-white/90 p-6 shadow-[0_1px_2px_rgba(19,23,46,.04),0_34px_80px_-44px_rgba(36,40,96,.45)] backdrop-blur-xl sm:p-9 lg:p-10"
          >
            <img src="/brand/presence-branding.jpg" alt="Presence — Be Present, Be Productive" className="mx-auto mb-5 block h-auto w-full max-w-[280px] object-contain" />
            <h2 className="font-display text-[30px] font-extrabold leading-tight tracking-[-0.045em] text-slate-950">Sign in to Presence</h2>

            <div className="mt-6">
              <div className="text-[11px] font-semibold text-slate-600">Choose your role</div>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {([
                  { value: 'OWNER' as const, label: 'Owner', detail: 'Manage your team', icon: Building2 },
                  { value: 'EMPLOYEE' as const, label: 'Employee', detail: 'View your work', icon: Users },
                ]).map(({ value, label, detail, icon: Icon }) => {
                  const selected = role === value;
                  const ownerRole = value === 'OWNER';
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => { setError(''); onRoleChange(value); }}
                      className={`group relative flex min-h-[66px] items-center gap-3 rounded-xl border px-3 text-left transition-all duration-200 sm:min-h-[76px] sm:px-3.5 ${
                        selected
                          ? ownerRole
                            ? 'border-indigo-300/70 bg-gradient-to-br from-indigo-50 to-indigo-100/50 text-indigo-800 shadow-[0_8px_18px_-16px_rgba(79,70,229,.45)]'
                            : 'border-teal-300/70 bg-gradient-to-br from-teal-50 to-teal-100/50 text-teal-800 shadow-[0_8px_18px_-16px_rgba(13,148,136,.4)]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors ${selected ? ownerRole ? 'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-600/25' : 'bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-md shadow-teal-700/25' : 'bg-slate-100 text-slate-500 group-hover:bg-white'}`}><Icon size={16} /></span>
                      <span className="min-w-0"><span className="block text-[11.5px] font-bold">{label}</span><span className={`mt-0.5 block text-[9px] font-medium ${selected ? ownerRole ? 'text-indigo-600/75' : 'text-teal-700/75' : 'text-slate-400'}`}>{detail}</span></span>
                      {selected && <span className={`absolute right-2.5 top-2.5 grid h-4 w-4 place-items-center rounded-[5px] text-white shadow-sm ${ownerRole ? 'bg-indigo-600' : 'bg-teal-700'}`}><Check size={10} strokeWidth={3} /></span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 20 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] leading-5 text-rose-700" role="alert">
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              {step === 'email' ? (
                <motion.div
                  key="email"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18 }}
                >
                  <form className="mt-5" onSubmit={requestCode}>
                    <label htmlFor="signin-email" className="mb-2 block text-[11px] font-semibold text-slate-600">
                      Work email
                    </label>
                    <div className="field-shell flex h-12 items-center gap-3 rounded-xl px-3.5">
                      <Mail size={16} className="text-slate-400" />
                      <input
                        id="signin-email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={320}
                        value={email}
                        onChange={event => setEmail(event.target.value)}
                        placeholder="you@company.com"
                        className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                      />
                    </div>
                    <button disabled={busy} className="btn-primary mt-4 h-12 w-full text-sm">
                      {busy ? <LoaderCircle size={16} className="animate-spin" /> : null}
                      Send sign-in code {!busy && <ArrowRight size={16} />}
                    </button>
                  </form>

                  <div className="my-5 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    <span className="h-px flex-1 bg-slate-900/[0.06]" />Or continue with<span className="h-px flex-1 bg-slate-900/[0.06]" />
                  </div>
                  {clientId ? (
                    <GoogleSignInButton onCredential={credential => { setError(''); void Promise.resolve(onGoogle(credential, role, 'SIGN_IN')).catch(err => setError(err instanceof Error ? err.message : 'Could not sign in.')); }} />
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-5 text-slate-500">
                      Google sign-in is unavailable until its client ID is configured.
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div key="code" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.18 }}>
                  <form className="mt-5" onSubmit={verifyCode}>
                    <button type="button" onClick={resetStep} className="mb-4 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 transition hover:text-indigo-700">
                      <ArrowLeft size={14} /> Change email
                    </button>
                    <label htmlFor="signin-code" className="mb-2 block text-[11px] font-semibold text-slate-600">
                      Six-digit code
                    </label>
                    <input
                      id="signin-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      autoFocus
                      value={code}
                      onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="field-shell h-16 w-full rounded-xl px-4 text-center font-mono text-2xl font-semibold tracking-[0.45em] text-slate-900 outline-none placeholder:text-slate-300"
                    />
                    <p className="mt-2.5 text-[11px] text-slate-500">
                      Enter the code sent to <span className="font-semibold text-slate-700">{email}</span>.
                    </p>
                    {devCode && (
                      <button
                        type="button"
                        onClick={() => setCode(devCode)}
                        className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <Check size={15} /> Tap to fill development code <span className="font-mono tracking-widest">{devCode}</span>
                      </button>
                    )}
                    <button disabled={busy || code.length !== 6} className="btn-primary mt-4 h-12 w-full text-sm">
                      {busy ? <LoaderCircle size={16} className="animate-spin" /> : null}
                      Verify and continue {!busy && <ArrowRight size={16} />}
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="my-6 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
              <span className="h-px flex-1 bg-slate-900/[0.06]" />Protected sign-in<span className="h-px flex-1 bg-slate-900/[0.06]" />
            </div>
            <p className="text-center text-[10px] leading-5 text-slate-400">
              By continuing, you agree to the{' '}
              <Link to="/terms" className="font-semibold text-slate-500 underline-offset-2 transition hover:text-indigo-700 hover:underline">Terms of Service</Link>{' '}
              and{' '}
              <Link to="/privacy" className="font-semibold text-slate-500 underline-offset-2 transition hover:text-indigo-700 hover:underline">Privacy Policy</Link>.
            </p>
          </motion.div>

          <motion.section
            whileHover={{ y: -2 }}
            transition={{ duration: 0.18 }}
            className="mt-4 flex items-center gap-3 rounded-xl border border-indigo-100/80 bg-gradient-to-r from-white/90 to-indigo-50/40 p-4 shadow-[0_1px_2px_rgba(19,23,46,.03),0_10px_24px_-22px_rgba(79,70,229,.4)] backdrop-blur sm:px-5"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
              <UserRoundPlus size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs font-semibold text-slate-900">New to Presence?</h3>
              <p className="mt-1 text-[10px] leading-4 text-slate-500">Create an owner account. Employees are added by their organisation.</p>
            </div>
            <button type="button" onClick={() => { setError(''); onStartRegister(); }} className="btn-ghost h-9 shrink-0 px-3 text-[11px] text-indigo-700">
              Register <ArrowRight size={13} />
            </button>
          </motion.section>

          <nav aria-label="About and legal" className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] font-semibold text-slate-400">
            <Link to="/" className="transition hover:text-indigo-700">Why Presence</Link>
            <Link to="/about" className="transition hover:text-indigo-700">About</Link>
            <Link to="/help" className="transition hover:text-indigo-700">Help &amp; support</Link>
            <Link to="/privacy" className="transition hover:text-indigo-700">Privacy</Link>
            <Link to="/terms" className="transition hover:text-indigo-700">Terms</Link>
          </nav>
          <p className="mt-2.5 text-center text-[9px] text-slate-300">© {new Date().getFullYear()} Presence · v{APP_VERSION}</p>
        </div>
      </motion.main>
    </div>
  );
}

