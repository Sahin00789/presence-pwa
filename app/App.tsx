import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, LogOut, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, restoreSession, setAccessToken } from '../api/client';
import { queryKeys } from '../api/queryClient';
import { useRealtimeUpdates } from '../api/useRealtimeUpdates';
import { EmployeeDashboard } from '../workspace/employee/screens/EmployeeDashboard';
import { OwnerDashboard } from '../workspace/owner/screens/OwnerDashboard';
import { SignIn, type SignInRole } from '../workspace/auth/screens/SignIn';
import { RoleSelectionScreen } from '../workspace/auth/screens/RoleSelectionScreen';
import { WorkspaceSetup } from '../workspace/owner/screens/WorkspaceSetup';
import { Brand } from '../workspace/shared/Components';
import { AssetAutoDownload } from '../workspace/shared/asset-manager/AssetAutoDownload';
import type { Dashboard, Membership, SessionInfo, User } from './types';

const SIGNED_OUT_KEY = 'presence:signed-out';
function setSignedOutFlag(value: boolean) {
  try { if (value) sessionStorage.setItem(SIGNED_OUT_KEY, '1'); else sessionStorage.removeItem(SIGNED_OUT_KEY); } catch { /* Storage can be unavailable in private mode. */ }
}
function isSignedOutFlagSet() {
  try { return sessionStorage.getItem(SIGNED_OUT_KEY) === '1'; } catch { return false; }
}

/**
 * A sign-out that happened while the API was unreachable still has to delete the
 * device session on the server. The HttpOnly refresh cookie identifies it, so we
 * only need to remember the intent and replay the request once we are online.
 */
const PENDING_LOGOUT_KEY = 'presence:pending-logout';
function setPendingLogout(value: boolean) {
  try { if (value) localStorage.setItem(PENDING_LOGOUT_KEY, '1'); else localStorage.removeItem(PENDING_LOGOUT_KEY); } catch { /* Storage can be unavailable in private mode. */ }
}
function hasPendingLogout() {
  try { return localStorage.getItem(PENDING_LOGOUT_KEY) === '1'; } catch { return false; }
}
async function flushPendingLogout() {
  if (!hasPendingLogout()) return;
  try {
    await api('/auth/logout', { method: 'POST', auth: false });
    setPendingLogout(false);
  } catch {
    // Keep the intent so the next online/visibility retry can finish it.
  }
}

export function App() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [selectedRole, setSelectedRole] = useState<SignInRole>('OWNER');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [section, setSection] = useState('Employees');
  const [formError, setFormError] = useState('');
  const [registering, setRegistering] = useState(() => new URLSearchParams(window.location.search).get('register') === '1');
  const dashboardQuery = useQuery({
    queryKey: queryKeys.ownerDashboard,
    queryFn: () => api<Dashboard>('/owner/dashboard'),
    enabled: Boolean(user && membership?.role === 'OWNER'),
  });
  const dashboard = dashboardQuery.data ?? null;
  useRealtimeUpdates(Boolean(user && membership), membership?.organisationId ?? null, () => void logout());

  async function loadDashboard() {
    return queryClient.fetchQuery({
      queryKey: queryKeys.ownerDashboard,
      queryFn: () => api<Dashboard>('/owner/dashboard'),
    });
  }
  async function loadSession(preferredRole?: SignInRole) {
    const info = await api<SessionInfo>('/auth/me'); setUser(info.user); setMemberships(info.memberships);
    const effectiveRole = preferredRole ?? (info.memberships.some(item => item.role === selectedRole) ? selectedRole : info.memberships[0]?.role);
    if (effectiveRole) setSelectedRole(effectiveRole);
    const available = effectiveRole ? info.memberships.filter(item => item.role === effectiveRole) : info.memberships;
    const active = available.length === 1 ? available[0] : null; setMembership(active);
    if (active?.role === 'OWNER') await loadDashboard();
    return { ...info, active };
  }
  const loadSessionRef = useRef(loadSession);
  loadSessionRef.current = loadSession;

  // Restore a remembered device session, including after the API was temporarily
  // unreachable. When the browser reconnects (or the server recovers while we are
  // online) a valid refresh cookie takes the user straight to their dashboard.
  useEffect(() => {
    if (user) return;
    let disposed = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    function scheduleRetry() {
      if (disposed || stopped) return;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => void attempt(), 10_000);
    }

    async function attempt() {
      if (disposed || stopped) return;
      try {
        if (hasPendingLogout()) {
          await flushPendingLogout();
          if (disposed) return;
          if (hasPendingLogout()) { scheduleRetry(); return; }
        }
        // Sign-out is explicit; never restore a session the user ended locally.
        if (isSignedOutFlagSet()) { stopped = true; return; }
        const restored = await restoreSession();
        if (disposed || stopped) return;
        if (restored === 'unauthorized') { stopped = true; return; }
        if (restored === 'offline') { scheduleRetry(); return; }
        await loadSessionRef.current();
      } catch {
        // The session may still be valid but a dependent request failed; keep any
        // partial state and retry on the next reconnect/visibility event.
        if (!disposed) scheduleRetry();
      } finally {
        // Always end the initial loader. Setting the user causes this effect to
        // clean up before the awaited session/dashboard load settles, so guarding
        // on `disposed` here would leave the app on "Preparing your workspace".
        setLoading(false);
      }
    }

    const handleOnline = () => { if (retryTimer) clearTimeout(retryTimer); void attempt(); };
    const handleVisible = () => { if (document.visibilityState === 'visible') void attempt(); };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisible);
    void attempt();
    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, [user]);

  async function signIn(credential: string, preferredRole: SignInRole = selectedRole, intent: 'SIGN_IN' | 'REGISTER_OWNER' = 'SIGN_IN') {
    setBusy(true); setFormError('');
    try {
      // Finish any queued offline sign-out before the new session replaces its cookie.
      await flushPendingLogout();
      const session = await api<{ accessToken: string }>('/auth/google/exchange', { method: 'POST', auth: false, body: JSON.stringify({ idToken: credential, role: preferredRole, intent }) });
      queryClient.clear();
      setPendingLogout(false);
      setSignedOutFlag(false);
      setAccessToken(session.accessToken); const result = await loadSession(preferredRole);
      toast.success(result.active ? 'Welcome back.' : intent === 'REGISTER_OWNER' ? 'Account verified. Finish setting up your workspace.' : 'Signed in. Finish setting up your workspace.');
    } catch (error) { const message = error instanceof Error ? error.message : 'Could not sign in. Please try again.'; toast.error(message); throw error; }
    finally { setBusy(false); }
  }
  async function requestEmailOtp(email: string) {
    setBusy(true); setFormError('');
    try {
      const result = await api<{ message: string; developmentOtp?: string }>('/auth/email/otp/request', { method: 'POST', auth: false, body: JSON.stringify({ email }) });
      toast.success(result.developmentOtp ? 'Development sign-in code is ready.' : 'If this email can sign in, a code has been sent.');
      return result.developmentOtp;
    } catch (error) { const message = error instanceof Error ? error.message : 'Could not send the sign-in code.'; toast.error(message); throw error; }
    finally { setBusy(false); }
  }
  async function verifyEmailOtp(email: string, code: string, name?: string, preferredRole: SignInRole = selectedRole, intent: 'SIGN_IN' | 'REGISTER_OWNER' = 'SIGN_IN') {
    setBusy(true); setFormError('');
    try {
      // Finish any queued offline sign-out before the new session replaces its cookie.
      await flushPendingLogout();
      const session = await api<{ accessToken: string }>('/auth/email/otp/verify', { method: 'POST', auth: false, body: JSON.stringify({ email, code, role: preferredRole, intent, ...(name ? { name } : {}) }) });
      queryClient.clear();
      setPendingLogout(false);
      setSignedOutFlag(false);
      setAccessToken(session.accessToken); const result = await loadSession(preferredRole);
      toast.success(result.active ? 'Welcome back.' : result.memberships.length ? 'Choose your workspace to continue.' : intent === 'REGISTER_OWNER' ? 'Account verified. Finish setting up your workspace.' : 'Signed in. Finish setting up your workspace.');
    } catch (error) { const message = error instanceof Error ? error.message : 'Could not verify the sign-in code.'; toast.error(message); throw error; }
    finally { setBusy(false); }
  }
  async function selectMembership(next: Membership) {
    queryClient.clear();
    setMembership(next);
    if (next.role === 'OWNER') {
      setBusy(true);
      try { await loadDashboard(); }
      catch (error) { const message = error instanceof Error ? error.message : 'Could not load your workspace.'; setFormError(message); toast.error(message); }
      finally { setBusy(false); }
    }
  }
  async function logout() {
    // Remember the sign-out before clearing local state. If the API is unreachable,
    // the request is replayed later so the device is still deleted on the server
    // (the HttpOnly refresh cookie identifies it, even after the access token expires).
    setPendingLogout(true);
    const request = api('/auth/logout', { method: 'POST' })
      .then(() => setPendingLogout(false))
      .catch(() => undefined);
    setSignedOutFlag(true);
    queryClient.clear(); setAccessToken(null); setUser(null); setMembership(null); setMemberships([]); setSection('Employees'); setMobileOpen(false);
    toast.success('You’re signed out.');
    await request;
  }
  async function createWorkspace(data: { organisationName: string; premisesName: string; address: string; latitude: number; longitude: number; allowedRadiusMeters: number; timezone: string }) {
    setBusy(true); setFormError('');
    try {
      const result = await api<{ organisation: { name: string }; premises: { name: string } }>('/organisations', { method: 'POST', body: JSON.stringify(data) });
      toast.success('Your workspace is ready.');
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create the workspace.';
      setFormError(message); toast.error(message);
      throw error;
    } finally { setBusy(false); }
  }
  async function enterWorkspace() {
    setBusy(true); setFormError('');
    try { await loadSession(); }
    catch (error) { const message = error instanceof Error ? error.message : 'Could not load your workspace.'; setFormError(message); toast.error(message); }
    finally { setBusy(false); }
  }

  if (loading) return (
    <div className="app-canvas grid min-h-screen place-items-center px-6 py-10">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <Brand />
        <p className="mt-5 text-[11px] font-medium tracking-[0.18em] uppercase text-slate-400">
          Be present <span className="mx-1 text-indigo-300">·</span> Be productive
        </p>
        <div className="relative mt-8 h-1 w-36 overflow-hidden rounded-full bg-indigo-100">
          <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-300 animate-loader-slide" />
        </div>
        <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Preparing your workspace</p>
      </div>
    </div>
  );
  const ownerNeedsWorkspace = Boolean(user && !membership && selectedRole === 'OWNER' && memberships.filter(item => item.role === 'OWNER').length === 0);
  const showOwnerOnboarding = (!user && registering) || ownerNeedsWorkspace;
  if (showOwnerOnboarding) {
    return (
      <WorkspaceSetup
        phase={user ? 'workspace' : 'auth'}
        busy={busy}
        error={formError}
        user={user}
        onRequestOtp={requestEmailOtp}
        onVerifyOtp={verifyEmailOtp}
        onGoogle={signIn}
        onCreate={createWorkspace}
        onEnter={() => { setRegistering(false); void enterWorkspace(); }}
        onBackToSignIn={() => { setRegistering(false); setFormError(''); window.history.replaceState({}, '', '/auth'); }}
        onLogout={() => { setRegistering(false); void logout(); }}
      />
    );
  }
  if (!user) return <SignIn busy={busy} role={selectedRole} onRoleChange={setSelectedRole} onGoogle={signIn} onRequestOtp={requestEmailOtp} onVerifyOtp={verifyEmailOtp} onStartRegister={() => { setFormError(''); setRegistering(true); window.history.replaceState({}, '', '/auth?register=1'); }} />;
  const roleMemberships = memberships.filter(item => item.role === selectedRole);
  if (roleMemberships.length === 0 && (memberships.length > 0 || selectedRole === 'EMPLOYEE')) return (
    <StateScreen
      title={`No ${selectedRole === 'OWNER' ? 'owner' : 'employee'} workspace found`}
      detail="This Google or email account is not assigned to the selected role. Sign out and choose the other role, or ask your organisation owner for access."
    >
      <button onClick={() => void logout()} className="btn-primary h-11 px-5 text-sm"><LogOut size={15} /> Sign out</button>
    </StateScreen>
  );
  if (roleMemberships.length > 1 && !membership) return <RoleSelectionScreen user={user} memberships={roleMemberships} onSelect={next => void selectMembership(next)} onLogout={() => void logout()} />;
  if (membership?.role === 'EMPLOYEE') return (
    <>
      <AssetAutoDownload />
      <EmployeeDashboard user={user} organisationId={membership.organisationId} onLogout={() => void logout()}/>
    </>
  );
  if (!membership) return <WorkspaceSetup phase="workspace" busy={busy} error={formError} user={user} onRequestOtp={requestEmailOtp} onVerifyOtp={verifyEmailOtp} onGoogle={signIn} onCreate={createWorkspace} onEnter={() => { setRegistering(false); void enterWorkspace(); }} onBackToSignIn={() => { setRegistering(false); setFormError(''); }} onLogout={() => { setRegistering(false); void logout(); }}/>;
  if (!dashboard) return (
    <StateScreen
      tone="danger"
      title="Couldn’t load your workspace"
      detail="Check your connection and try again, or sign out and use a different account."
    >
      <button onClick={() => void loadDashboard().catch(() => toast.error('Dashboard is unavailable.'))} className="btn-primary h-11 px-5 text-sm"><RefreshCw size={15} /> Try again</button>
      <button onClick={() => void logout()} className="btn-ghost h-11 px-5 text-sm"><LogOut size={15} /> Sign out</button>
    </StateScreen>
  );
  return (
    <>
      <AssetAutoDownload />
      <OwnerDashboard user={user} data={dashboard} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} section={section} setSection={setSection} onLogout={() => void logout()} onUserUpdate={setUser}/>
    </>
  );
}

function StateScreen({ title, detail, tone = 'brand', children }: { title: string; detail: ReactNode; tone?: 'brand' | 'danger'; children: ReactNode }) {
  return (
    <main className="app-canvas grid min-h-screen place-items-center px-4 py-10">
      <section className="animate-rise w-full max-w-md rounded-[18px] border border-white/80 bg-gradient-to-b from-white/95 to-white/88 p-8 text-center shadow-[0_1px_2px_rgba(19,23,46,.04),0_30px_70px_-38px_rgba(36,40,96,.4)] backdrop-blur-xl sm:p-9">
        <div className="flex justify-center"><Brand /></div>
        <span className={`mx-auto mt-7 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br shadow-sm ring-1 ring-inset ${tone === 'danger' ? 'from-rose-50 to-rose-100/70 text-rose-600 ring-rose-200/70' : 'from-indigo-50 to-indigo-100/70 text-indigo-600 ring-indigo-200/70'}`}>
          <Activity size={20} />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.04em] text-slate-950">{title}</h1>
        <p className="mt-2 text-[13px] leading-6 text-slate-500">{detail}</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">{children}</div>
      </section>
    </main>
  );
}


