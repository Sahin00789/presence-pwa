import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Activity, Bell, ChevronRight, LogOut, MapPin, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Avatar, Brand as AppBrand } from '../../shared/Components';
import { initials, money } from '../../shared/format';
import type { EmployeeAttendanceHistory, EmployeeDashboard as EmployeeDashboardData, EmployeeSalary, OvertimeAssignment, User } from '../../../app/types';
import { EmployeeWorkspaceTabs, type EmployeeTab } from '../tabs/EmployeeWorkspaceTabs';
import { DashboardLayout } from '../../shared/layouts/DashboardLayout';
import { DesktopDashboardLayout } from '../../shared/layouts/DesktopDashboardLayout';
import { MobileDashboardLayout } from '../../shared/layouts/MobileDashboardLayout';
import { SecondaryScreenAdapter } from '../../shared/layouts/SecondaryScreenAdapter';
import EmployeeAttendanceScreen, { type AttendanceFilter } from './EmployeeAttendanceScreen';
import EmployeeSalaryScreen, { type SalaryEntryFilter } from './EmployeeSalaryScreen';
import EmployeeTodayScreen from './EmployeeTodayScreen';

import { AboutScreen, HelpSupportScreen, PrivacyPolicyScreen, TermsOfServiceScreen } from '../../shared/info/InfoScreens';
import { BiometricAssetsScreen } from '../../shared/asset-manager/BiometricAssetsScreen';
import { infoSectionLabels, type InfoPageKey } from '../../shared/info/InfoContent';

const EmployeeProfileScreen = lazy(() => import('./EmployeeProfileScreen'));
const EmployeeMenu = lazy(() => import('./EmployeeMenu'));
const EmployeeShiftScheduleScreen = lazy(() => import('./EmployeeShiftScheduleScreen'));
const EmployeeOvertimeScreen = lazy(() => import('./EmployeeOvertimeScreen'));
const EmployeeHolidaysScreen = lazy(() => import('./EmployeeHolidaysScreen'));
const EmployeeLeavePanel = lazy(() => import('./EmployeeLeavePanel').then(module => ({ default: module.EmployeeLeavePanel })));

const secondaryScreenTitles: Record<string, string> = {
  'My shifts': 'My shifts',
  Overtime: 'Overtime',
  Leave: 'Leave requests',
  Holidays: 'Holidays',
  'My profile': 'My profile',
  'Biometric assets': 'Biometric assets',
  'Help & support': 'Help & support',
  About: 'About Presence',
  Privacy: 'Privacy Policy',
  Terms: 'Terms of Service',
};

export function EmployeeDashboard({ user, organisationId, onLogout }: { user: User; organisationId: string; onLogout: () => void }) {
  const dashboardQuery = useQuery({
    queryKey: queryKeys.employeeDashboard(organisationId),
    queryFn: () => api<EmployeeDashboardData>(`/employee/dashboard?organisationId=${encodeURIComponent(organisationId)}`),
  });
  const data = dashboardQuery.data ?? null;
  const loading = dashboardQuery.isLoading;
  const currentBusinessMonth = data?.date.slice(0, 7) ?? new Date().toISOString().slice(0, 7);
  const [section, setSection] = useState<EmployeeTab>('Today');
  const [salaryMonth, setSalaryMonth] = useState<string | null>(null);
  const [salaryEntryFilter, setSalaryEntryFilter] = useState<SalaryEntryFilter>('all');
  const [attendanceMonth, setAttendanceMonth] = useState<string | null>(null);
  const [attendanceFilter, setAttendanceFilter] = useState<AttendanceFilter>('all');
  const [profileImageUrl, setProfileImageUrl] = useState(user.avatarUrl ?? null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  const overtimeQuery = useQuery({
    queryKey: queryKeys.employeeOvertime,
    queryFn: () => api<OvertimeAssignment[]>('/employee/overtime'),
    enabled: section === 'Today' || section === 'Overtime',
  });
  const overtimeRows = overtimeQuery.data ?? [];
  const selectedSalaryMonth = salaryMonth ?? currentBusinessMonth;
  const salaryStartMonth = [
    data?.employee.joiningDate?.slice(0, 7),
    ...(data?.recentEarnings ?? []).map(row => row.earningDate.slice(0, 7)),
  ].filter((value): value is string => Boolean(value)).sort()[0];
  const salaryQuery = useQuery({
    queryKey: queryKeys.employeeSalary(organisationId, selectedSalaryMonth),
    queryFn: () => api<EmployeeSalary>(`/employee/salary?organisationId=${encodeURIComponent(organisationId)}&month=${encodeURIComponent(selectedSalaryMonth)}`),
    enabled: Boolean(data) && section === 'Salary',
  });
  const selectedAttendanceMonth = attendanceMonth ?? currentBusinessMonth;
  const attendanceStartMonth = data?.employee.joiningDate?.slice(0, 7);
  const attendanceQuery = useQuery({
    queryKey: queryKeys.employeeAttendance(organisationId, selectedAttendanceMonth),
    queryFn: () => api<EmployeeAttendanceHistory>(`/employee/attendance?organisationId=${encodeURIComponent(organisationId)}&month=${encodeURIComponent(selectedAttendanceMonth)}`),
    enabled: Boolean(data) && section === 'Attendance',
  });

  const dashboardRefreshing = dashboardQuery.isFetching
    || (section === 'Today' && overtimeQuery.isFetching)
    || (section === 'Attendance' && attendanceQuery.isFetching)
    || (section === 'Salary' && salaryQuery.isFetching);

  async function refreshDashboard() {
    const requests: Array<Promise<unknown>> = [dashboardQuery.refetch()];
    if (section === 'Today') requests.push(overtimeQuery.refetch());
    if (section === 'Attendance') requests.push(attendanceQuery.refetch());
    if (section === 'Salary') requests.push(salaryQuery.refetch());
    await Promise.all(requests);
  }

  useEffect(() => {
    if (dashboardQuery.error) {
      toast.error(dashboardQuery.error instanceof Error ? dashboardQuery.error.message : 'Could not load your workspace.');
    }
  }, [dashboardQuery.error]);
  useEffect(() => {
    if (salaryQuery.error) {
      toast.error(salaryQuery.error instanceof Error ? salaryQuery.error.message : 'Could not load your salary summary.');
    }
  }, [salaryQuery.error]);
  useEffect(() => {
    if (attendanceQuery.error) {
      toast.error(attendanceQuery.error instanceof Error ? attendanceQuery.error.message : 'Could not load your attendance history.');
    }
  }, [attendanceQuery.error]);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const employeeName = data?.employee.fullName ?? user.name ?? user.email;
  const isSecondaryScreen = ['My shifts', 'Overtime', 'Leave', 'Holidays', 'My profile', 'Biometric assets', 'About', 'Help & support', 'Privacy', 'Terms'].includes(section);
  const go = (next: EmployeeTab) => {
    setSection(next);
    setMobileMenuOpen(false);
  };
  const openInfo = (page: InfoPageKey) => go(infoSectionLabels[page] as EmployeeTab);
  const manageScreen = section === 'My shifts' && data ? (
    <Suspense fallback={<div className="skeleton h-64 rounded-xl" />}>
      <EmployeeShiftScheduleScreen data={data} isRefreshing={dashboardQuery.isFetching} onRefresh={() => void dashboardQuery.refetch()} />
    </Suspense>
  ) : section === 'Overtime' ? (
    <Suspense fallback={<div className="skeleton h-64 rounded-xl" />}>
      <EmployeeOvertimeScreen
        rows={overtimeRows}
        loading={overtimeQuery.isLoading}
        refreshing={overtimeQuery.isFetching}
        timeZone={data?.premises.timezone ?? 'Asia/Kolkata'}
        onRefresh={() => void overtimeQuery.refetch()}
      />
    </Suspense>
  ) : section === 'Leave' && data ? (
    <Suspense fallback={<div className="skeleton h-64 rounded-xl" />}>
      <EmployeeLeavePanel organisationId={organisationId} timeZone={data.premises.timezone} />
    </Suspense>
  ) : section === 'Holidays' && data ? (
    <Suspense fallback={<div className="skeleton h-64 rounded-xl" />}>
      <EmployeeHolidaysScreen holidays={data.holidays} isRefreshing={dashboardQuery.isFetching} onRefresh={() => void dashboardQuery.refetch()} />
    </Suspense>
  ) : null;
  const profileScreen = data ? (
    <Suspense fallback={<div className="skeleton h-64 rounded-xl" />}>
      <EmployeeProfileScreen
        data={data}
        imageUrl={profileImageUrl}
        onImageUpdated={setProfileImageUrl}
        isRefreshing={dashboardQuery.isFetching}
        onRefresh={() => void dashboardQuery.refetch()}
      />
    </Suspense>
  ) : null;
  const secondaryScreen = manageScreen
    ?? (section === 'My profile' ? profileScreen : null)
    ?? (section === 'Biometric assets' ? <BiometricAssetsScreen /> : null)
    ?? (section === 'About' ? <AboutScreen onNavigate={openInfo} embedded theme="employee" /> : null)
    ?? (section === 'Help & support' ? <HelpSupportScreen embedded /> : null)
    ?? (section === 'Privacy' ? <PrivacyPolicyScreen onNavigate={openInfo} embedded /> : null)
    ?? (section === 'Terms' ? <TermsOfServiceScreen onNavigate={openInfo} embedded /> : null)
    ?? (dashboardQuery.error ? (
      <div className="surface-solid p-6 text-center">
        <h2 className="font-display text-lg font-bold text-slate-900">Could not load this screen</h2>
        <p className="mt-1 text-xs text-slate-500">Refresh your workspace and try again.</p>
        <button type="button" onClick={() => void dashboardQuery.refetch()} className="btn-primary mt-4 h-9 px-4 text-xs">Try again</button>
      </div>
    ) : <div className="skeleton h-64 rounded-xl" />);

  const mobileBrand = (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-600 to-teal-800 text-sm font-bold text-white shadow-md shadow-emerald-900/20">
        {data?.organisation.logoUrl ? <img src={data.organisation.logoUrl} alt="" className="h-full w-full rounded-xl object-cover" /> : initials(data?.organisation.name ?? 'Presence').slice(0, 1)}
      </span>
      <span className="min-w-0">
        <strong className="block max-w-[42vw] truncate text-[13px] font-semibold leading-4 text-slate-900">{data?.organisation.name ?? 'Presence'}</strong>
        <small className="block truncate text-[10px] leading-4 text-slate-500">{data?.premises.name ? `${data.premises.name} · Employee` : 'Employee workspace'}</small>
      </span>
    </div>
  );
  return (
    <DashboardLayout theme="employee">
      {(!isMobile || !isSecondaryScreen) && (
        <MobileDashboardLayout
          theme="employee"
          brand={mobileBrand}
          menuBrand={<AppBrand compact />}
          actions={<EmployeeNotifications data={data} organisationId={organisationId} onNavigate={go} />}
          navigation={<EmployeeWorkspaceTabs active={section} onChange={go} placement="mobile" />}
          menu={
            <Suspense fallback={<div className="skeleton min-h-64 rounded-xl" />}>
              {mobileMenuOpen && (
                <EmployeeMenu
                  employeeName={employeeName}
                  designation={data?.employee.designation ?? null}
                  imageUrl={profileImageUrl}
                  organisationName={data?.organisation.name ?? 'Employee workspace'}
                  organisationLogoUrl={data?.organisation.logoUrl ?? null}
                  premisesName={data?.premises.name}
                  section={section}
                  onNavigate={go}
                  onLogout={() => { setMobileMenuOpen(false); onLogout(); }}
                />
              )}
            </Suspense>
          }
          menuOpen={mobileMenuOpen}
          onMenuOpenChange={setMobileMenuOpen}
        />
      )}

      <DesktopDashboardLayout
        theme="employee"
        sidebar={
          <div className="flex h-full flex-col">
            <div className="mb-7 flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-[10px] bg-teal-300/15 text-teal-100 ring-1 ring-teal-100/20">
                  <img src="/icons/icon-192.png" alt="" className="h-full w-full object-cover" />
                </span>
                <span className="font-display text-lg font-extrabold tracking-[-0.035em] text-white">
                  presence<span className="text-teal-200/80">.</span>
                </span>
              </div>
            </div>

            <EmployeeWorkspaceTabs active={section} onChange={go} />

            <div className="mt-auto pt-8">
              <div className="rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.025] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,.05)]">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => go('My profile')}
                    aria-label="Open profile"
                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300/50"
                  >
                    <Avatar name={employeeName} imageUrl={profileImageUrl} size="sm" />
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-[11px] font-semibold text-white">{employeeName}</strong>
                      <span className="block text-[10px] text-white/40">{data?.employee.designation ?? 'Employee'}</span>
                    </span>
                    <ChevronRight size={14} className="shrink-0 text-white/30" />
                  </button>
                  <button onClick={onLogout} aria-label="Sign out" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/40 transition hover:bg-white/10 hover:text-rose-300">
                    <LogOut size={15} />
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1.5 text-[9px] text-white/35">
                  <MapPin size={10} /> {data?.premises.name ?? 'Workspace'}
                </div>
              </div>
              <p className="mt-3 px-1 text-[9px] font-medium tracking-[0.16em] text-white/20">PRESENCE · EMPLOYEE</p>
            </div>
          </div>
        }
        header={
          <>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-800">{data?.organisation.name ?? 'Employee workspace'}</div>
              {data?.employee.designation ? (
                <div className="mt-0.5 truncate text-[10px] text-slate-400">{data.employee.designation}</div>
              ) : null}
            </div>
            <div className="flex items-center gap-2.5">
              <EmployeeNotifications data={data} organisationId={organisationId} onNavigate={go} />
            </div>
          </>
        }
      />

      <div className="min-w-0 w-full px-4 pb-28 pt-4 sm:px-6 sm:pt-5 lg:px-8 lg:pb-8">
        {isMobile && isSecondaryScreen ? null : loading && !data ? (
          <div className="space-y-4">
            <div className="skeleton h-40 rounded-[18px]" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {[1, 2, 3].map(index => <div key={index} className="skeleton h-28 rounded-[16px]" />)}
            </div>
            <div className="skeleton h-64 rounded-[16px]" />
          </div>
        ) : data ? (
          <>
            {section === 'Today' && data && (
              <EmployeeTodayScreen
                data={data}
                overtime={overtimeRows}
                monthEarnings={data.summary.monthlyEarnedInr}
                monthPaid={data.summary.monthlyPaidInr}
                monthDue={data.summary.monthlyDueInr}
                organisationId={organisationId}
                onRecorded={async () => { await Promise.all([dashboardQuery.refetch(), overtimeQuery.refetch()]); }}
                onOpenBiometricAssets={() => go('Biometric assets')}
                isRefreshing={dashboardRefreshing}
                onRefresh={() => void refreshDashboard()}
              />
            )}

            {section === 'Attendance' && data && (
              <EmployeeAttendanceScreen
                month={selectedAttendanceMonth}
                maxMonth={currentBusinessMonth}
                startMonth={attendanceStartMonth}
                onMonthChange={setAttendanceMonth}
                history={attendanceQuery.data}
                loading={attendanceQuery.isLoading}
                timeZone={data.premises.timezone}
                filter={attendanceFilter}
                onFilterChange={setAttendanceFilter}
                isRefreshing={dashboardRefreshing}
                onRefresh={() => void refreshDashboard()}
              />
            )}


            {section === 'Salary' && (
              <EmployeeSalaryScreen
                month={selectedSalaryMonth}
                maxMonth={currentBusinessMonth}
                startMonth={salaryStartMonth}
                onMonthChange={setSalaryMonth}
                salary={salaryQuery.data}
                loading={salaryQuery.isLoading}
                filter={salaryEntryFilter}
                onFilterChange={setSalaryEntryFilter}
                isRefreshing={dashboardRefreshing}
                onRefresh={() => void refreshDashboard()}
              />
            )}

            {!isMobile && isSecondaryScreen && secondaryScreen}

          </>
        ) : (
          <div className="surface-solid p-8 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-rose-50 to-rose-100/70 text-rose-600 ring-1 ring-inset ring-rose-200/70"><Activity size={22} /></span>
            <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight text-slate-950">Workspace unavailable</h2>
            <p className="mt-2 text-sm text-slate-500">We couldn&apos;t load your employee workspace. Please try again.</p>
            <button onClick={() => void dashboardQuery.refetch()} className="btn-primary mt-5 h-10 px-4 text-xs">Try again</button>
          </div>
        )}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {isMobile && isSecondaryScreen && (
          <SecondaryScreenAdapter key={section} title={secondaryScreenTitles[section] ?? section} onBack={() => go('Today')}>
            <div className="min-w-0 w-full px-4 py-4 pb-28 sm:px-6 lg:px-8">
              {secondaryScreen}
            </div>
          </SecondaryScreenAdapter>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}

type EmployeeNotificationItem = {
  key: string;
  label: string;
  detail: string;
  section: EmployeeTab;
  tone: string;
};

function EmployeeNotifications({
  data,
  organisationId,
  onNavigate,
}: {
  data: EmployeeDashboardData | null;
  organisationId: string;
  onNavigate: (section: EmployeeTab) => void;
}) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [now, setNow] = useState(() => Date.now());
  const leaveQuery = useQuery({
    queryKey: queryKeys.employeeLeave,
    queryFn: () => api<Array<{ status: string }>>(`/employee/leave?organisationId=${encodeURIComponent(organisationId)}`),
    staleTime: 30_000,
    enabled: Boolean(data),
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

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

  const items: EmployeeNotificationItem[] = [];
  if (data) {
    const formatTime = (value: string) => new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: data.premises.timezone,
    }).format(new Date(value));

    if (data.face.status !== 'ENROLLED') {
      items.push({
        key: 'face',
        label: 'Face enrollment needed',
        detail: 'Enroll your face so attendance verification works.',
        section: 'Biometric assets',
        tone: 'text-rose-600 bg-rose-50 ring-rose-100',
      });
    }

    const todayShift = data.schedule.find(row => row.workDate === data.date);
    if (todayShift) {
      const start = new Date(todayShift.scheduledStart).getTime();
      const end = new Date(todayShift.scheduledEnd).getTime();
      if (!todayShift.clockInAt) {
        const upcoming = now < start;
        items.push({
          key: 'shift-start',
          label: upcoming ? `Shift starts at ${formatTime(todayShift.scheduledStart)}` : 'Today’s shift is waiting for clock-in',
          detail: upcoming
            ? `${todayShift.shiftName} at ${data.premises.name}.`
            : `${todayShift.shiftName} started at ${formatTime(todayShift.scheduledStart)}. Clock in to record attendance.`,
          section: 'Today',
          tone: 'text-teal-700 bg-teal-50 ring-teal-100',
        });
      } else if (!todayShift.clockOutAt) {
        items.push({
          key: 'shift-end',
          label: now >= end ? 'Clock out for today' : `Clock out after ${formatTime(todayShift.scheduledEnd)}`,
          detail: `${todayShift.shiftName} is in progress at ${data.premises.name}.`,
          section: 'Today',
          tone: 'text-amber-700 bg-amber-50 ring-amber-100',
        });
      }
    }

    if (data.summary.monthlyDueInr > 0) {
      items.push({
        key: 'salary',
        label: `${money(data.summary.monthlyDueInr)} salary due`,
        detail: 'Review your earnings and recorded payments.',
        section: 'Salary',
        tone: 'text-indigo-700 bg-indigo-50 ring-indigo-100',
      });
    }
  }

  const pendingLeave = (leaveQuery.data ?? []).filter(row => row.status === 'PENDING').length;
  if (pendingLeave > 0) {
    items.push({
      key: 'leave',
      label: `${pendingLeave} pending leave ${pendingLeave === 1 ? 'request' : 'requests'}`,
      detail: 'Waiting for owner review.',
      section: 'Leave',
      tone: 'text-amber-700 bg-amber-50 ring-amber-100',
    });
  }

  const signature = (item: EmployeeNotificationItem) => `${item.key}|${item.label}|${item.detail}`;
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
                      {count ? `${count} pending update${count === 1 ? '' : 's'}` : 'Your workspace updates'}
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
                      {visibleItems.map(item => (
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
                      <span className="mt-1 block text-[12px] leading-5 text-slate-500">No pending employee notifications.</span>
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

