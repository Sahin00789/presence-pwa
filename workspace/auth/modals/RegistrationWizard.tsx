import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, Mail, MapPin, ShieldCheck, UserRound, X } from 'lucide-react';
import type { SignInRole } from '../screens/SignIn';
import { GoogleSignInButton } from '../screens/GoogleSignInButton';

type Props = {
  busy: boolean;
  onClose: () => void;
  onRequestOtp: (email: string) => Promise<string | undefined>;
  onVerifyOtp: (email: string, code: string, name: string, role: SignInRole, intent?: 'SIGN_IN' | 'REGISTER_OWNER') => Promise<void>;
  onGoogle: (credential: string, role: SignInRole) => void | Promise<void>;
};

const journey = [
  { key: 'account', label: 'Account', icon: UserRound },
  { key: 'verify', label: 'Verify', icon: Mail },
  { key: 'org', label: 'Organisation', icon: Building2 },
  { key: 'premises', label: 'Premises', icon: MapPin },
  { key: 'done', label: 'Done', icon: CheckCircle2 },
] as const;

export function RegistrationWizard({ busy, onClose, onRequestOtp, onVerifyOtp, onGoogle }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState('');
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const stepIndex = step === 'details' ? 0 : 1;

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      setDevCode(await onRequestOtp(email.trim()));
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the verification code.');
    }
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await onVerifyOtp(email.trim(), code, name.trim(), 'OWNER', 'REGISTER_OWNER');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify the code.');
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 grid place-items-end overflow-y-auto bg-slate-950/60 p-0 backdrop-blur-sm sm:place-items-center sm:p-4"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <motion.section
        initial={{ opacity: 0, y: 22, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.985 }}
        transition={{ duration: 0.26, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-title"
        className="my-auto max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:rounded-[18px]"
      >
        <header className="border-b border-slate-900/[0.06] bg-gradient-to-r from-indigo-50/60 to-transparent px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/25 ring-1 ring-inset ring-white/15 sm:grid">
                <Building2 size={19} />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">Owner registration</p>
                <h2 id="register-title" className="mt-1 font-display text-2xl font-extrabold tracking-[-0.035em] text-slate-950">
                  {step === 'details' ? 'Create your owner account' : 'Verify your email'}
                </h2>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">
                  {step === 'details' ? 'Start with your account, then set up your organisation and premises.' : `Enter the 6-digit code sent to ${email}.`}
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Close registration" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 overflow-x-auto">
            <ol className="flex min-w-[520px] items-start gap-0">
              {journey.map((item, i) => {
                const active = i === stepIndex;
                const done = i < stepIndex;
                const last = i === journey.length - 1;
                return (
                  <li key={item.key} className="flex min-w-0 flex-1 items-start">
                    <div className="flex min-w-0 flex-col items-center">
                      <span className={`grid h-9 w-9 place-items-center rounded-full border-2 text-[11px] font-bold transition ${done ? 'border-emerald-500 bg-emerald-500 text-white' : active ? 'border-indigo-600 bg-indigo-600 text-white shadow-[0_0_0_4px_rgba(79,70,229,0.12)]' : 'border-slate-200 bg-white text-slate-400'}`}>
                        {done ? <Check size={15} strokeWidth={2.5} /> : <item.icon size={15} />}
                      </span>
                      <span className={`mt-2 text-center text-[10px] font-semibold leading-4 ${active ? 'text-indigo-700' : done ? 'text-emerald-700' : 'text-slate-400'}`}>{item.label}</span>
                    </div>
                    {!last && <div className={`mt-[18px] h-0.5 flex-1 rounded-full mx-2 ${done ? 'bg-emerald-400' : active ? 'bg-gradient-to-r from-indigo-400 to-slate-200' : 'bg-slate-200'}`} aria-hidden="true" />}
                  </li>
                );
              })}
            </ol>
          </div>
        </header>

        <div className="p-5 sm:p-7">
          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] leading-5 text-rose-700" role="alert">
              {error}
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: step === 'details' ? -8 : 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: step === 'details' ? 8 : -8 }}
              transition={{ duration: 0.18 }}
            >
              {step === 'details' ? (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
                  <div>
                    <form onSubmit={sendCode} className="grid gap-4">
                      <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
                        Full name
                        <input required maxLength={180} autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Your name" className="field-shell h-11 w-full rounded-xl px-3.5 text-sm font-normal text-slate-900 outline-none placeholder:text-slate-400" />
                      </label>
                      <label className="grid gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600">
                        Work email
                        <span className="field-shell flex h-11 items-center gap-2.5 rounded-xl px-3">
                          <Mail size={15} className="text-slate-400" />
                          <input required type="email" autoComplete="email" maxLength={320} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@company.com" className="h-full min-w-0 flex-1 bg-transparent text-sm font-normal text-slate-900 outline-none placeholder:text-slate-400" />
                        </span>
                      </label>
                      <button disabled={busy} className="btn-primary h-11 w-full text-sm">
                        Continue with email {!busy && <ArrowRight size={16} />}
                      </button>
                    </form>

                    <div className="my-5 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      <span className="h-px flex-1 bg-slate-900/[0.06]" />Or sign up with Google<span className="h-px flex-1 bg-slate-900/[0.06]" />
                    </div>
                    <GoogleSignInButton onCredential={credential => { setError(''); void Promise.resolve(onGoogle(credential, 'OWNER')).catch(err => setError(err instanceof Error ? err.message : 'Could not continue with Google.')); }} />
                  </div>

                  <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-white p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-indigo-700 shadow-sm ring-1 ring-inset ring-indigo-100">
                        <ShieldCheck size={17} />
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-indigo-950">What happens next</div>
                        <ul className="mt-3 grid gap-2 text-[10.5px] leading-5 text-indigo-900/75">
                          <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />Verify your owner account.</li>
                          <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />Add organisation and premises details.</li>
                          <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />Review and create your workspace.</li>
                        </ul>
                      </div>
                    </div>
                    <div className="mt-4 rounded-xl bg-white/80 px-3 py-2.5 text-[10px] leading-5 text-slate-500 ring-1 ring-inset ring-indigo-100/80">
                      Employee accounts are created by an owner. Employees should use <strong className="font-semibold text-slate-700">Sign in</strong>, not Register.
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={verify} className="mx-auto max-w-md">
                  <button type="button" onClick={() => { setStep('details'); setCode(''); setDevCode(undefined); setError(''); }} className="mb-5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 transition hover:text-indigo-700">
                    <ArrowLeft size={14} /> Edit account details
                  </button>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] text-slate-600">
                    <div className="font-semibold text-slate-800">{name || 'Owner account'}</div>
                    <div className="mt-0.5">Code sent to <strong className="font-semibold text-slate-800">{email}</strong></div>
                  </div>
                  <label htmlFor="register-otp" className="mb-2 mt-5 block text-[11px] font-semibold text-slate-600">Six-digit code</label>
                  <input id="register-otp" autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" className="field-shell h-16 w-full rounded-2xl px-4 text-center font-mono text-2xl font-semibold tracking-[0.45em] text-slate-900 outline-none placeholder:text-slate-300" />
                  {devCode && (
                    <button type="button" onClick={() => setCode(devCode)} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100">
                      <Check size={15} /> Tap to fill development code <span className="font-mono tracking-widest">{devCode}</span>
                    </button>
                  )}
                  <button disabled={busy || code.length !== 6} className="btn-primary mt-4 h-11 w-full text-sm">
                    {busy ? 'Verifying…' : 'Verify and continue to workspace setup'} {!busy && <ArrowRight size={16} />}
                  </button>
                  <p className="mt-3 text-center text-[10px] leading-5 text-slate-400">After verification, you’ll add your organisation and premises details.</p>
                </form>
              )}
            </motion.div>
          </AnimatePresence>

          <p className="mt-6 text-center text-[10px] leading-5 text-slate-400">
            By continuing, you agree to the{' '}
            <Link to="/terms" className="font-semibold text-slate-500 underline-offset-2 transition hover:text-indigo-700 hover:underline">Terms of Service</Link>{' '}
            and{' '}
            <Link to="/privacy" className="font-semibold text-slate-500 underline-offset-2 transition hover:text-indigo-700 hover:underline">Privacy Policy</Link>.
          </p>
        </div>
      </motion.section>
    </motion.div>
  );
}
