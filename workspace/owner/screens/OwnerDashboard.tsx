import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Building2, CalendarDays, ChevronRight, Clock3, Loader2, LogOut, MapPin, Pencil, Plus, Power, Timer, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Badge, Brand as AppBrand, PageHeader, RefreshButton, SectionHeader, StatCard } from '../../shared/Components';
import { initials } from '../../shared/format';
import type { Dashboard, User } from '../../../app/types';
import { ShiftAssignmentsScreen } from './ShiftAssignmentsScreen';
import { OwnerAttendanceScreen } from './OwnerAttendanceScreen';
import { OwnerEarningsScreen } from './OwnerEarningsScreen';
import { OwnerOvertimeScreen } from './OwnerOvertimeScreen';
import { OwnerHolidaysScreen } from './OwnerHolidaysScreen';
import { OwnerLeaveScreen } from './OwnerLeaveScreen';
import { OwnerSettingsScreen } from './OwnerSettingsScreen';
import { OwnerWorkspaceTabs } from '../tabs/OwnerWorkspaceTabs';
import { OwnerEmployeesScreen } from './OwnerEmployeesScreen';
import { OwnerWorkforceScreen } from './OwnerWorkforceScreen';
import { DashboardLayout } from '../../shared/layouts/DashboardLayout';
import { DesktopDashboardLayout } from '../../shared/layouts/DesktopDashboardLayout';
import { MobileDashboardLayout } from '../../shared/layouts/MobileDashboardLayout';
import { SecondaryScreenAdapter } from '../../shared/layouts/SecondaryScreenAdapter';
import { ShiftDefinitionModal } from '../modals/ShiftDefinitionModal';
import { AboutScreen, HelpSupportScreen, PrivacyPolicyScreen, TermsOfServiceScreen } from '../../shared/info/InfoScreens';
import { BiometricAssetsScreen } from '../../shared/asset-manager/BiometricAssetsScreen';
import { infoSectionLabels, type InfoPageKey } from '../../shared/info/InfoContent';

const supportSections = ['About', 'Help & support', 'Privacy', 'Terms', 'Biometric assets'];

const secondaryScreenTitles: Record<string, string> = {
  Workforce: 'Workforce',
  Shifts: 'Shift definitions',
  Assignments: 'Shift assignments',
  Overtime: 'Overtime',
  Holidays: 'Holidays & off-days',
  Leave: 'Leave requests',
  Organisation: 'Organisation & premises',
  Profile: 'Profile',
  'Biometric assets': 'Biometric assets',
  About: 'About Presence',
  'Help & support': 'Help & support',
  Privacy: 'Privacy Policy',
  Terms: 'Terms of Service',
};

export function OwnerDashboard({
  user,
  data,
  mobileOpen,
  setMobileOpen,
  section,
  setSection,
  onLogout,
  onUserUpdate,
}: {
  user: User;
  data: Dashboard;
  mobileOpen: boolean;
  setMobileOpen: (value: boolean) => void;
  section: string;
  setSection: (value: string) => void;
  onLogout: () => void;
  onUserUpdate: (user: User) => void;
}) {
  const queryClient = useQueryClient();
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  const [organisationLogoUrl, setOrganisationLogoUrl] = useState(data.organisation.logoUrl);
  const [profileImageUrl, setProfileImageUrl] = useState(user.avatarUrl ?? null);

  function handleProfileImageChange(url: string | null) {
    setProfileImageUrl(url);
    onUserUpdate({ ...user, avatarUrl: url });
  }

  async function refreshWorkspace() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard });
  }

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const go = (label: string) => {
    setSection(label);
    setMobileOpen(false);
  };
  const openInfo = (page: InfoPageKey) => go(infoSectionLabels[page]);
  const isSecondary = ['Workforce', 'Shifts', 'Assignments', 'Overtime', 'Holidays', 'Leave', 'Organisation', 'Profile', ...supportSections].includes(section);
  const secondaryContent =
    section === 'Workforce' ? <OwnerWorkforceScreen summary={data.summary} todayAttendance={data.attendance} timeZone={data.premises.timezone} today={data.date} onNavigate={go} /> : section === 'Shifts' ? <ManagementPanel /> : section === 'Assignments' ? <ShiftAssignmentsScreen /> : section === 'Overtime' ? <OwnerOvertimeScreen timeZone={data.premises.timezone} /> : section === 'Holidays' ? <OwnerHolidaysScreen today={data.date} timeZone={data.premises.timezone} /> : section === 'Leave' ? <OwnerLeaveScreen timeZone={data.premises.timezone} /> : section === 'Organisation' ? <OwnerSettingsScreen view="organisation" data={data} user={user} logoUrl={organisationLogoUrl} profileImageUrl={profileImageUrl} onLogoChange={setOrganisationLogoUrl} onProfileImageChange={handleProfileImageChange} onProfileUpdated={onUserUpdate} onWorkspaceUpdated={refreshWorkspace} /> : section === 'Profile' ? <OwnerSettingsScreen view="profile" data={data} user={user} logoUrl={organisationLogoUrl} profileImageUrl={profileImageUrl} onLogoChange={setOrganisationLogoUrl} onProfileImageChange={handleProfileImageChange} onProfileUpdated={onUserUpdate} onWorkspaceUpdated={refreshWorkspace} /> : section === 'Biometric assets' ? <BiometricAssetsScreen /> : section === 'Help & support' ? <HelpSupportScreen /> : section === 'About' ? <AboutScreen onNavigate={openInfo} theme="owner" /> : section === 'Privacy' ? <PrivacyPolicyScreen onNavigate={openInfo} /> : <TermsOfServiceScreen onNavigate={openInfo} />;

  const ownerMenu = (
    <>
      <button
        type="button"
        onClick={() => go('Organisation')}
        aria-current={section === 'Organisation' ? 'page' : undefined}
        className={`mt-7 w-full rounded-xl border p-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,.06)] transition ${section === 'Organisation' ? 'border-white/20 bg-gradient-to-br from-white/[0.11] to-white/[0.05] ring-1 ring-inset ring-white/10' : 'border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.03] hover:border-white/15 hover:from-white/[0.09] hover:to-white/[0.04]'}`}
      >
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-[11px] font-bold text-white shadow-md shadow-indigo-950/40 ring-1 ring-inset ring-white/15">
            {organisationLogoUrl ? <img src={organisationLogoUrl} alt="" className="h-full w-full rounded-lg object-cover" /> : initials(data.organisation.name).slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-xs font-semibold text-white">{data.organisation.name}</strong>
            <span className="block text-[10px] text-white/40">Organisation &amp; premises</span>
          </div>
          <ChevronRight size={15} className="shrink-0 text-white/35" />
        </div>
      </button>

      <div className="mt-7">
        <OwnerWorkspaceTabs active={section} onChange={go} placement="sidebar" />
      </div>

      <div className="mt-auto pt-8">
        <div className="rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.025] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,.05)]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => go('Profile')}
              aria-label="Open profile"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50"
            >
              <Avatar name={user.name ?? user.email} imageUrl={profileImageUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <strong className="block truncate text-[11px] font-semibold text-white">{user.name ?? user.email}</strong>
                <span className="block text-[10px] text-white/40">Owner</span>
              </div>
              <ChevronRight size={14} className="shrink-0 text-white/30" />
            </button>
            <button
              onClick={onLogout}
              className="grid h-8 w-8 place-items-center rounded-lg text-white/40 transition hover:bg-white/10 hover:text-rose-300"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
        <p className="mt-3 px-1 text-[9px] font-medium tracking-[0.16em] text-white/20">PRESENCE · WORKFORCE OS</p>
      </div>
    </>
  );

  const ownerMobileMenu = (
    <>
      <button
        type="button"
        onClick={() => go('Organisation')}
        aria-current={section === 'Organisation' ? 'page' : undefined}
        className={`mb-5 w-full rounded-xl border p-3.5 text-left shadow-[0_1px_2px_rgba(19,23,46,.04)] transition ${section === 'Organisation' ? 'border-indigo-200 bg-gradient-to-b from-indigo-50/60 to-white ring-1 ring-inset ring-indigo-100' : 'border-slate-200/90 bg-gradient-to-b from-white to-slate-50/60 hover:border-indigo-200 hover:from-white hover:to-indigo-50/30'}`}
      >
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-1 ring-inset ring-indigo-200/60">
            {organisationLogoUrl ? <img src={organisationLogoUrl} alt="" className="h-full w-full rounded-lg object-cover" /> : <Building2 size={18} strokeWidth={1.9} />}
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-[13px] font-semibold text-slate-900">{data.organisation.name}</strong>
            <span className="mt-1.5 flex min-w-0 items-center gap-1 border-t border-slate-200/70 pt-1.5 text-[10px] text-slate-500">
              <MapPin size={11} className="shrink-0" />
              <span className="truncate">{data.premises.name}</span>
            </span>
          </div>
          <span className="rounded-md bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">Owner</span>
          <ChevronRight size={15} className="shrink-0 text-slate-300" />
        </div>
      </button>

      <div className="mt-1">
        <OwnerWorkspaceTabs active={section} onChange={go} placement="menu" />
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/60 p-3 shadow-[0_1px_2px_rgba(19,23,46,.04)]">
          <button
            type="button"
            onClick={() => go('Profile')}
            aria-label="Open profile"
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            <Avatar name={user.name ?? user.email} imageUrl={profileImageUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-[11px] font-semibold text-slate-800">{user.name ?? user.email}</strong>
              <span className="block text-[10px] text-slate-400">Owner account</span>
            </div>
            <ChevronRight size={14} className="shrink-0 text-slate-300" />
          </button>
          <button onClick={onLogout} className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-rose-50 px-3 text-[10px] font-semibold text-rose-600 ring-1 ring-inset ring-rose-200/60 transition hover:bg-rose-100" aria-label="Sign out">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>
    </>
  );

  const mobileBrand = (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#6f67ff] to-[#4a40d4] text-sm font-bold text-white shadow-md ring-1 ring-inset ring-white/15 shadow-indigo-500/25">
        {organisationLogoUrl ? <img src={organisationLogoUrl} alt="" className="h-full w-full rounded-lg object-cover" /> : initials(data.organisation.name).slice(0, 1)}
      </span>
      <span className="min-w-0">
        <strong className="block max-w-[42vw] truncate text-[13px] font-semibold leading-4 text-slate-900">{data.organisation.name}</strong>
        <small className="block text-[10px] leading-4 text-slate-500">Owner workspace</small>
      </span>
    </div>
  );

  const mobileMenuBrand = <AppBrand compact />;

  return (
    <DashboardLayout theme="owner">
      {!isSecondary && (
        <MobileDashboardLayout
          theme="owner"
          brand={mobileBrand}
          menuBrand={mobileMenuBrand}
          actions={<OwnerNotifications data={data} onNavigate={go} />}
          navigation={<OwnerWorkspaceTabs active={section} onChange={go} placement="mobile" />}
          menu={ownerMobileMenu}
          menuOpen={mobileOpen}
          onMenuOpenChange={setMobileOpen}
        />
      )}

      <DesktopDashboardLayout
        theme="owner"
        sidebar={
          <>
            <div className="px-1">
              <div className="flex items-center justify-between">
                <Brand />
                <Badge tone="brand" dot>Owner</Badge>
              </div>
            </div>
            {ownerMenu}
          </>
        }
        header={
          <>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">{data.organisation.name}</span>
              <span className="text-slate-300">/</span>
              <strong className="font-semibold text-slate-800">{section}</strong>
            </div>
            <div className="flex items-center gap-2.5">
              <OwnerNotifications data={data} onNavigate={go} />
            </div>
          </>
        }
      />

      {isMobile ? (
        <>
          <AnimatePresence mode="wait" initial={false}>
            {isSecondary && (
              <SecondaryScreenAdapter
                key={section}
                title={secondaryScreenTitles[section] ?? section}
                onBack={() => go(['Privacy', 'Terms'].includes(section) ? 'About' : 'Employees')}
              >
                {secondaryContent}
              </SecondaryScreenAdapter>
            )}
          </AnimatePresence>
          {!isSecondary && (section === 'Attendance' ? <OwnerAttendanceScreen data={data} /> : section === 'Ledger' ? <OwnerEarningsScreen today={data.date} registrationDate={data.organisation.registrationDate} /> : <OwnerEmployeesScreen summary={data.summary} todayAttendance={data.attendance} timeZone={data.premises.timezone} today={data.date} onNavigate={go} />)}
        </>
      ) : isSecondary ? (
        secondaryContent
      ) : section === 'Attendance' ? (
        <OwnerAttendanceScreen data={data} />
      ) : section === 'Ledger' ? (
        <OwnerEarningsScreen today={data.date} registrationDate={data.organisation.registrationDate} />
      ) : (
        <OwnerEmployeesScreen summary={data.summary} todayAttendance={data.attendance} timeZone={data.premises.timezone} today={data.date} onNavigate={go} />
      )}
    </DashboardLayout>
  );
}

/* ------------------------------------------------------------------ */
/* Brand used inside the dark sidebar                                  */
/* ------------------------------------------------------------------ */
function OwnerNotifications({ data, onNavigate }: { data: Dashboard; onNavigate: (section: string) => void }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const leaveQuery = useQuery({
    queryKey: queryKeys.ownerLeave,
    queryFn: () => api<Array<{ status: string }>>('/owner/leave'),
    staleTime: 30_000,
  });
  const pendingLeave = (leaveQuery.data ?? []).filter((r) => r.status === 'PENDING').length;
  const notArrived = data.summary.notArrived;

  const items = [
    notArrived > 0
      ? { key: 'attendance', label: `${notArrived} not arrived today`, detail: 'Open attendance to review clock-ins.', section: 'Attendance', tone: 'text-rose-600 bg-rose-50 ring-rose-100' }
      : null,
    pendingLeave > 0
      ? { key: 'leave', label: `${pendingLeave} pending leave ${pendingLeave === 1 ? 'request' : 'requests'}`, detail: 'Review and approve leave requests.', section: 'Leave', tone: 'text-amber-700 bg-amber-50 ring-amber-100' }
      : null,
  ].filter(Boolean) as Array<{ key: string; label: string; detail: string; section: string; tone: string }>;
  const signature = (item: (typeof items)[number]) => `${item.key}|${item.label}|${item.detail}`;
  const visibleItems = items.filter(item => !dismissed.has(signature(item)));
  const count = visibleItems.length;

  useEffect(() => {
    const active = new Set(items.map(signature));
    setDismissed(previous => {
      const next = new Set([...previous].filter(value => active.has(value)));
      return next.size === previous.size ? previous : next;
    });
  }, [items]);

  const clearAll = () => setDismissed(new Set(items.map(signature)));

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        aria-label={count ? `Open notifications, ${count} pending` : 'Open notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell size={16} />
        {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{count}</span>}
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Notifications">
              <motion.button
                type="button"
                aria-label="Close notifications"
                className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'tween', duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-0 right-0 flex h-dvh w-full max-w-[420px] flex-col border-l border-slate-200 bg-white shadow-[-24px_0_60px_-30px_rgba(15,23,42,.35)]"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div>
                    <strong className="block text-sm font-semibold text-slate-900">Notifications</strong>
                    <span className="mt-0.5 block text-[11px] text-slate-500">
                      {count ? `${count} pending update${count === 1 ? '' : 's'}` : 'Workspace updates'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {count > 0 && (
                      <button
                        type="button"
                        onClick={clearAll}
                        className="rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                      >
                        Clear all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
                      aria-label="Close notifications"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3">
                  {visibleItems.length ? (
                    <div className="space-y-2">
                      {visibleItems.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => { onNavigate(item.section); setOpen(false); }}
                          className="flex w-full items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 px-3 py-3 text-left transition hover:border-slate-300 hover:bg-white"
                        >
                          <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset ${item.tone}`}>
                            <Bell size={14} />
                          </span>
                          <span className="min-w-0">
                            <strong className="block text-[12px] font-semibold text-slate-800">{item.label}</strong>
                            <span className="mt-1 block text-[11px] leading-5 text-slate-500">{item.detail}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-full min-h-40 flex-col items-center justify-center px-6 text-center">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                        <Bell size={20} />
                      </span>
                      <strong className="mt-4 block text-sm font-semibold text-slate-800">All caught up</strong>
                      <span className="mt-1 block text-[12px] leading-5 text-slate-500">No pending workspace notifications.</span>
                    </div>
                  )}
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-[10px] bg-white/10 text-white ring-1 ring-white/15">
        <img src="/icons/icon-192.png" alt="" className="h-full w-full object-cover" />
      </span>
      <span className="font-display text-lg font-extrabold tracking-[-0.035em] text-white">
        presence<span className="text-indigo-300/80">.</span>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shift setup (secondary screen)                                      */
type ShiftRow = { id: string; shiftName: string; dayName: string; startTime: string; endTime: string; fullShiftThresholdMinutes: number; halfShiftThresholdMinutes: number; isActive: boolean };

const SHIFT_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function shiftDuration(start: string, end: string) {
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  return Math.max(0, toMinutes(end) - toMinutes(start));
}

function ManagementPanel() {
  const queryClient = useQueryClient();
  const shiftsQuery = useQuery({
    queryKey: queryKeys.shifts,
    queryFn: () => api<ShiftRow[]>('/shifts'),
  });
  const shifts = shiftsQuery.data ?? [];
  const loading = shiftsQuery.isLoading;
  const refreshing = shiftsQuery.isFetching && !shiftsQuery.isLoading;
  const [creatingFor, setCreatingFor] = useState<string | null>(null);
  const [editingShift, setEditingShift] = useState<ShiftRow | null>(null);
  const [deletingShift, setDeletingShift] = useState<ShiftRow | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    if (shiftsQuery.error) {
      toast.error(shiftsQuery.error instanceof Error ? shiftsQuery.error.message : 'Could not load shifts.');
    }
  }, [shiftsQuery.error]);

  async function refreshShifts() {
    await Promise.all([
      shiftsQuery.refetch(),
      queryClient.invalidateQueries({ queryKey: ['employee'] }),
    ]);
  }

  async function toggleActive(shift: ShiftRow) {
    setTogglingId(shift.id);
    try {
      const updated = await api<ShiftRow>(`/shifts/${shift.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !shift.isActive }),
      });
      queryClient.setQueryData<ShiftRow[]>(queryKeys.shifts, current => current?.map(row => (row.id === shift.id ? { ...row, ...updated } : row)));
      await queryClient.invalidateQueries({ queryKey: ['employee'] });
      toast.success(`${shift.shiftName} ${updated.isActive ? 'activated' : 'paused'}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update shift status.');
    } finally {
      setTogglingId(null);
    }
  }

  const activeCount = shifts.filter(shift => shift.isActive).length;
  const daysCovered = new Set(shifts.map(shift => shift.dayName)).size;
  const grouped = new Map(SHIFT_DAYS.map(day => [day, shifts.filter(shift => shift.dayName === day)]));

  return (
    <div className="w-full px-4 py-4 md:px-8">
      <PageHeader
        eyebrow="Setup · Shift definitions"
        title="Shift definitions"
        description="Create reusable weekday shifts before assigning them to employees."
        headerActions={<RefreshButton label="Refresh shift definitions" isFetching={loading || refreshing} onRefresh={() => void shiftsQuery.refetch()} />}
      />

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        <StatCard label="Shift definitions" value={shifts.length} hint="Reusable weekly templates" icon={<CalendarDays size={16} />} tone="brand" />
        <StatCard label="Active shifts" value={activeCount} hint={`${shifts.length - activeCount} paused`} icon={<Power size={16} />} tone="success" />
        <StatCard label="Days covered" value={`${daysCovered}/7`} hint={daysCovered === 7 ? 'Full week scheduled' : 'Weekdays still open'} icon={<Timer size={16} />} tone="info" />
      </div>

      <section className="surface-solid w-full overflow-hidden">
        <SectionHeader
          title="Configured shifts"
          description={`${shifts.length} definitions · ${activeCount} active`}
          icon={<CalendarDays size={17} />}
          actions={<Badge tone="brand">{shifts.length} total</Badge>}
        />
        {loading ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3, 4, 5, 6].map(index => <div key={index} className="skeleton h-44 rounded-[12px]" />)}</div>
        ) : (
          <div className="grid w-full gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {SHIFT_DAYS.map(day => {
              const dayShifts = grouped.get(day) ?? [];
              const dayActive = dayShifts.some(shift => shift.isActive);
              return (
                <article key={day} className="group/day flex min-h-44 flex-col overflow-hidden rounded-[12px] border border-slate-900/[0.07] bg-gradient-to-b from-white to-slate-50/40 shadow-[0_1px_2px_rgba(19,23,46,.04)] transition duration-300 hover:-translate-y-0.5 hover:border-indigo-200/80 hover:shadow-[0_14px_28px_-24px_rgba(79,70,229,.4)]">
                  <header className="flex items-center gap-2.5 border-b border-slate-900/[0.05] bg-gradient-to-r from-slate-50/80 to-white px-3 py-2.5">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[11px] font-bold uppercase tracking-wide ${
                      dayActive ? 'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/25' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {day.slice(0, 3)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-sm font-bold text-slate-900">{day}</h2>
                      <p className="mt-0.5 text-[10px] text-slate-400">{dayShifts.length ? `${dayShifts.length} ${dayShifts.length === 1 ? 'shift' : 'shifts'}` : 'No shifts configured'}</p>
                    </div>
                    <button
                      onClick={() => setCreatingFor(day)}
                      aria-label={`Create shift for ${day}`}
                      title={`Create shift for ${day}`}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-900/[0.06] bg-white text-slate-400 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <Plus size={15} />
                    </button>
                  </header>
                  <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                    {dayShifts.length ? dayShifts.map(shift => (
                      <div key={shift.id} className="rounded-lg border border-slate-900/[0.05] bg-slate-50/60 p-2.5 transition hover:border-indigo-100 hover:bg-indigo-50/30">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <strong className="block truncate text-xs font-semibold text-slate-800">{shift.shiftName}</strong>
                            <span className="mt-1 flex items-center gap-1.5 text-[10px] tabular-nums text-slate-500">
                              <Clock3 size={11} className="text-indigo-500" />
                              {shift.startTime.slice(0, 5)} – {shift.endTime.slice(0, 5)}
                              <span className="text-slate-300">·</span>
                              {formatMinutes(shiftDuration(shift.startTime, shift.endTime))}
                            </span>
                          </div>
                          <button
                            onClick={() => void toggleActive(shift)}
                            disabled={togglingId === shift.id}
                            aria-label={`${shift.isActive ? 'Pause' : 'Activate'} ${shift.shiftName}`}
                            title={shift.isActive ? 'Pause shift' : 'Activate shift'}
                            className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border transition disabled:opacity-40 ${
                              shift.isActive
                                ? 'border-emerald-200/70 bg-emerald-50 text-emerald-600 hover:border-emerald-300 hover:bg-emerald-100'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-indigo-200 hover:text-indigo-600'
                            }`}
                          >
                            <Power size={12} />
                          </button>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[9px] font-medium text-slate-500">
                          <span className="rounded-md bg-white px-2 py-1 ring-1 ring-inset ring-slate-900/[0.04]">Full shift · {formatMinutes(shift.fullShiftThresholdMinutes)}</span>
                          <span className="rounded-md bg-white px-2 py-1 ring-1 ring-inset ring-slate-900/[0.04]">Half shift · {formatMinutes(shift.halfShiftThresholdMinutes)} ({shift.fullShiftThresholdMinutes > 0 ? Math.round((shift.halfShiftThresholdMinutes / shift.fullShiftThresholdMinutes) * 100) : 0}%)</span>
                        </div>
                        <div className="mt-2 flex items-center gap-1 border-t border-slate-900/[0.05] pt-2">
                          <button
                            type="button"
                            onClick={() => setEditingShift(shift)}
                            aria-label={`Edit ${shift.shiftName} on ${day}`}
                            title="Edit shift"
                            className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold text-slate-500 transition hover:bg-white hover:text-indigo-600"
                          >
                            <Pencil size={11} /> Edit shift
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingShift(shift)}
                            aria-label={`Delete ${shift.shiftName} on ${day}`}
                            title="Delete shift"
                            className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold text-slate-500 transition hover:bg-white hover:text-rose-600"
                          >
                            <Trash2 size={11} /> Delete shift
                          </button>
                        </div>
                      </div>
                    )) : (
                      <button
                        onClick={() => setCreatingFor(day)}
                        className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center transition hover:border-indigo-300 hover:bg-indigo-50/40"
                      >
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-400 transition group-hover/day:bg-indigo-100 group-hover/day:text-indigo-500">
                          <Clock3 size={15} />
                        </span>
                        <span className="text-[10px] font-medium text-slate-400">No shifts set for {day}</span>
                        <span className="text-[10px] font-semibold text-indigo-600">Create the first shift</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      {creatingFor && (
        <ShiftDefinitionModal
          dayName={creatingFor}
          onClose={() => setCreatingFor(null)}
          onSaved={refreshShifts}
        />
      )}
      {editingShift && (
        <ShiftDefinitionModal
          dayName={editingShift.dayName}
          shift={editingShift}
          onClose={() => setEditingShift(null)}
          onSaved={refreshShifts}
        />
      )}
      {deletingShift && (
        <DeleteShiftDialog
          shift={deletingShift}
          onClose={() => setDeletingShift(null)}
          onDeleted={refreshShifts}
        />
      )}
    </div>
  );
}

function DeleteShiftDialog({
  shift,
  onClose,
  onDeleted,
}: {
  shift: ShiftRow;
  onClose: () => void;
  onDeleted: () => Promise<void> | void;
}) {
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const matchesName = confirmation.trim() === shift.shiftName.trim();

  useEffect(() => {
    setConfirmation('');
  }, [shift.id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!matchesName) {
      toast.error('Type the shift name to confirm.');
      return;
    }
    setSaving(true);
    try {
      await api(`/shifts/${shift.id}`, { method: 'DELETE' });
      toast.success('Shift deleted.');
      await onDeleted();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete shift.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-end bg-slate-950/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <form onSubmit={event => void submit(event)} role="dialog" aria-modal="true" aria-labelledby="delete-shift-title" className="animate-rise w-full rounded-t-[24px] border border-white/70 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-[16px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-rose-50 to-rose-100/80 text-rose-600 ring-1 ring-inset ring-rose-200/60"><Trash2 size={18} /></span>
            <div>
              <p className="eyebrow text-rose-500">Shift · Delete</p>
              <h3 id="delete-shift-title" className="mt-1 font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">Delete shift</h3>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close delete dialog" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Remove <strong className="font-semibold text-slate-700">{shift.shiftName}</strong> on {shift.dayName} ({shift.startTime.slice(0, 5)} – {shift.endTime.slice(0, 5)})?
          Shifts that already have dated assignments cannot be deleted — pause them instead so attendance and earnings stay intact.
        </p>
        <label className="mt-4 block">
          <span className="text-[11px] font-semibold tracking-wide text-slate-600">
            Type <strong className="font-bold text-slate-800">{shift.shiftName}</strong> to confirm
          </span>
          <input
            value={confirmation}
            onChange={event => setConfirmation(event.target.value)}
            disabled={saving}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            placeholder="Type the shift name"
            className={`field-shell mt-1.5 h-10 w-full rounded-lg px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 ${
              confirmation && !matchesName ? 'ring-1 ring-inset ring-rose-200' : ''
            }`}
          />
          <span className="mt-1.5 block text-[10px] text-slate-400">The name must match exactly to enable deletion.</span>
        </label>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost h-11 px-5 text-sm">Keep shift</button>
          <button type="submit" disabled={saving || !matchesName} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Deleting…</> : 'Delete shift'}
          </button>
        </div>
      </form>
    </div>
  );
}
