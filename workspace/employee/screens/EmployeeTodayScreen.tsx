import { useEffect, useMemo, useState } from 'react';
import { Activity, CalendarDays, Check, Clock3, Coins, Info, PartyPopper, ScanFace, Scale, Sparkles, Timer, Wallet } from 'lucide-react';
import { Badge, Empty, RefreshButton, SectionHeader, StatCard } from '../../shared/Components';
import { money } from '../../shared/format';
import { buildEmployeeSessions, durationText, sessionStateLabel, sessionStateTone, type EmployeeSession } from '../../shared/employeeSessions';
import type { AttendanceVerificationType, EmployeeDashboard, OvertimeAssignment } from '../../../app/types';
import { AttendanceVerificationDialog } from '../modals/AttendanceVerificationDialog';

type TodayCardType = 'CLOCKED_IN_SHIFT' | 'CLOCKED_IN_OVERTIME' | 'RUNNING_SHIFT' | 'RUNNING_OVERTIME' | 'UPCOMING_SHIFT' | 'UPCOMING_OVERTIME' | 'LEAVE' | 'HOLIDAY' | 'NO_WORK';
type TodayTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';
type TodayCard = {
  type: TodayCardType;
  session: EmployeeSession | null;
  title: string;
  badge: string;
  tone: TodayTone;
  cta: string;
  action: AttendanceVerificationType | null;
  helper: string | null;
  live: boolean;
};
type TodayWorkCardKind = 'overtime' | 'holiday' | 'offday' | 'shift';
type OffdayScope = 'premises' | 'employee';
type TodayWorkCard =
  | { kind: 'overtime' | 'shift'; session: EmployeeSession }
  | { kind: 'holiday'; title: string }
  | { kind: 'offday'; scope: OffdayScope };

function todayWorkCardVisual(kind: TodayWorkCardKind) {
  switch (kind) {
    case 'overtime':
      return { surface: 'border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50 shadow-[0_12px_28px_-24px_rgba(180,83,9,.55)]', icon: 'bg-amber-100 text-amber-700 ring-amber-200/80', glyph: <Timer size={17} /> };
    case 'holiday':
      return { surface: 'border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-indigo-50 shadow-[0_12px_28px_-24px_rgba(2,132,199,.5)]', icon: 'bg-sky-100 text-sky-700 ring-sky-200/80', glyph: <PartyPopper size={17} /> };
    case 'offday':
      return { surface: 'border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-slate-50 shadow-[0_12px_28px_-24px_rgba(109,40,217,.4)]', icon: 'bg-violet-100 text-violet-700 ring-violet-200/80', glyph: <CalendarDays size={17} /> };
    default:
      return { surface: 'border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-cyan-50 shadow-[0_12px_28px_-24px_rgba(13,148,136,.5)]', icon: 'bg-teal-100 text-teal-700 ring-teal-200/80', glyph: <CalendarDays size={17} /> };
  }
}

function todayCardVisual(type: TodayCardType) {
  switch (type) {
    case 'CLOCKED_IN_SHIFT':
      return { surface: 'border-emerald-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(16,185,129,.22),transparent_44%),linear-gradient(135deg,#ecfdf5,#f0fdfa_52%,#eef2ff)] shadow-[0_18px_44px_-34px_rgba(5,150,105,.55)]', icon: 'bg-emerald-600 text-white ring-white/30', glyph: <Activity size={20} /> };
    case 'CLOCKED_IN_OVERTIME':
      return { surface: 'border-amber-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(245,158,11,.24),transparent_44%),linear-gradient(135deg,#fffbeb,#fefce8_52%,#f0fdfa)] shadow-[0_18px_44px_-34px_rgba(180,83,9,.45)]', icon: 'bg-amber-500 text-white ring-white/30', glyph: <Timer size={20} /> };
    case 'RUNNING_SHIFT':
      return { surface: 'border-teal-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(45,212,191,.22),transparent_44%),linear-gradient(135deg,#f0fdfa,#ecfeff_52%,#eef2ff)] shadow-[0_18px_44px_-34px_rgba(13,148,136,.55)]', icon: 'bg-teal-700 text-white ring-white/30', glyph: <ScanFace size={20} /> };
    case 'RUNNING_OVERTIME':
      return { surface: 'border-amber-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(251,191,36,.22),transparent_44%),linear-gradient(135deg,#fffbeb,#fef9c3_52%,#f0fdfa)] shadow-[0_18px_44px_-34px_rgba(180,83,9,.4)]', icon: 'bg-amber-500 text-white ring-white/30', glyph: <Timer size={20} /> };
    case 'UPCOMING_SHIFT':
      return { surface: 'border-sky-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(56,189,248,.18),transparent_44%),linear-gradient(135deg,#f0f9ff,#eef2ff_55%,#f8fafc)] shadow-[0_18px_44px_-34px_rgba(2,132,199,.35)]', icon: 'bg-sky-600 text-white ring-white/30', glyph: <CalendarDays size={20} /> };
    case 'UPCOMING_OVERTIME':
      return { surface: 'border-amber-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(251,191,36,.2),transparent_44%),linear-gradient(135deg,#fffbeb,#fef9c3_52%,#f0fdfa)] shadow-[0_18px_44px_-34px_rgba(180,83,9,.35)]', icon: 'bg-amber-500 text-white ring-white/30', glyph: <Timer size={20} /> };
    case 'LEAVE':
      return { surface: 'border-sky-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(125,211,252,.24),transparent_44%),linear-gradient(135deg,#f0f9ff,#e0f2fe_52%,#f8fafc)] shadow-[0_18px_44px_-34px_rgba(2,132,199,.35)]', icon: 'bg-sky-600 text-white ring-white/30', glyph: <CalendarDays size={20} /> };
    case 'HOLIDAY':
      return { surface: 'border-amber-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(251,191,36,.22),transparent_44%),linear-gradient(135deg,#fffbeb,#fef3c7_52%,#f8fafc)] shadow-[0_18px_44px_-34px_rgba(180,83,9,.35)]', icon: 'bg-amber-500 text-white ring-white/30', glyph: <PartyPopper size={20} /> };
    default:
      return { surface: 'border-slate-200/70 bg-[radial-gradient(circle_at_88%_10%,rgba(148,163,184,.18),transparent_44%),linear-gradient(135deg,#f8fafc,#f1f5f9_52%,#ecfeff)] shadow-[0_18px_44px_-34px_rgba(15,23,42,.3)]', icon: 'bg-teal-700 text-white ring-white/30', glyph: <Sparkles size={20} /> };
  }
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function EmployeeTodayScreen({
  data,
  overtime,
  monthEarnings,
  monthPaid,
  monthDue,
  organisationId,
  onRecorded,
  onOpenBiometricAssets,
  isRefreshing = false,
  onRefresh,
}: {
  data: EmployeeDashboard;
  overtime: OvertimeAssignment[];
  monthEarnings: number;
  monthPaid: number;
  monthDue: number;
  organisationId: string;
  onRecorded: () => Promise<void>;
  onOpenBiometricAssets?: () => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [clockTarget, setClockTarget] = useState<{ assignmentId: string; verificationType: AttendanceVerificationType; shiftName: string } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const shiftRows = useMemo(() => {
    const open = data.recentAttendance.filter(row =>
      row.clockInAt && !row.clockOutAt && new Date(row.scheduledEnd).getTime() + 12 * 60 * 60_000 >= nowMs,
    );
    const openIds = new Set(open.map(row => row.assignmentId));
    return [...data.schedule.filter(row => !openIds.has(row.assignmentId)), ...open];
  }, [data, nowMs]);
  const sessions = useMemo(
    () => buildEmployeeSessions(shiftRows, overtime, data.date, nowMs),
    [data.date, overtime, shiftRows, nowMs],
  );
  const faceReady = data.face.status === 'ENROLLED';
  const fmtTime = (value: string) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: data.premises.timezone }).format(new Date(value));
  const fmtDate = (value: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  const clockActionFor = (session: EmployeeSession): AttendanceVerificationType | null => {
    if (session.kind !== 'shift') return null;
    if (session.attendanceStatus === 'LEAVE' || session.attendanceStatus === 'HOLIDAY' || session.attendanceStatus === 'OFF_DAY') return null;
    if (session.clockInAt && !session.clockOutAt) return 'DEPARTURE';
    if (session.clockInAt) return null;
    if (session.state === 'current') return 'ARRIVAL';
    if (session.state === 'upcoming' && new Date(session.start).getTime() - nowMs <= 30 * 60_000) return 'ARRIVAL';
    return null;
  };
  const todayShiftSessions = sessions.filter(session => session.kind === 'shift' && session.workDate === data.date);
  const todayOvertimeSessions = sessions.filter(session => session.kind === 'overtime' && session.workDate === data.date);
  const todayHoliday = data.holidays.find(holiday => holiday.date === data.date) ?? null;
  const todayWeekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' })
    .format(new Date(`${data.date}T12:00:00Z`));
  const isPremisesOffday = data.premisesWorkdays.length > 0 && !data.premisesWorkdays.includes(todayWeekday);
  const isEmployeeOffday = data.weeklyWorkdays.length > 0 && !data.weeklyWorkdays.includes(todayWeekday);
  const offdayScope: OffdayScope | null = todayHoliday ? null : isPremisesOffday ? 'premises' : isEmployeeOffday ? 'employee' : null;
  const liveShiftSession = sessions.find(session => session.kind === 'shift' && session.state === 'live') ?? null;
  const liveOvertimeSession = sessions.find(session => session.kind === 'overtime' && session.state === 'live') ?? null;
  const actionableShift = sessions.find(session => session.kind === 'shift' && clockActionFor(session) === 'ARRIVAL') ?? null;
  const actionableOvertime = sessions.find(session => session.kind === 'overtime' && session.state === 'current') ?? null;
  const nextUpcomingSession = sessions.find(session => session.state === 'upcoming') ?? null;
  const leaveShiftToday = todayShiftSessions.find(session => session.attendanceStatus === 'LEAVE') ?? null;
  const todayWorkCards: TodayWorkCard[] = [
    ...todayOvertimeSessions
      .filter(session => session.state === 'live' || session.state === 'current' || session.state === 'upcoming')
      .map(session => ({ kind: 'overtime' as const, session })),
    ...(todayHoliday ? [{ kind: 'holiday' as const, title: todayHoliday.name }] : []),
    ...(offdayScope ? [{ kind: 'offday' as const, scope: offdayScope }] : []),
    ...todayShiftSessions
      .filter(session => session.state === 'live' || session.state === 'current' || session.state === 'upcoming')
      .map(session => ({ kind: 'shift' as const, session })),
  ];
  const todayCard: TodayCard = (() => {
    if (liveShiftSession) return { type: 'CLOCKED_IN_SHIFT', session: liveShiftSession, title: liveShiftSession.title, badge: 'CLOCKED IN', tone: 'success', cta: 'Verify & clock out', action: 'DEPARTURE', helper: null, live: true };
    if (liveOvertimeSession) return { type: 'CLOCKED_IN_OVERTIME', session: liveOvertimeSession, title: liveOvertimeSession.title, badge: 'ON OVERTIME', tone: 'warning', cta: 'Overtime in progress', action: null, helper: null, live: true };
    if (actionableShift) return { type: 'RUNNING_SHIFT', session: actionableShift, title: actionableShift.title, badge: 'CLOCK-IN OPEN', tone: 'success', cta: 'Verify & clock in', action: 'ARRIVAL', helper: faceReady ? 'Face, blink liveness, and one location check are required.' : 'Ask your owner to enroll your face before clocking in.', live: false };
    if (actionableOvertime) return { type: 'RUNNING_OVERTIME', session: actionableOvertime, title: actionableOvertime.title, badge: 'OVERTIME WINDOW OPEN', tone: 'info', cta: 'Overtime window open', action: null, helper: 'Overtime clock-in is managed from the overtime section.', live: false };
    if (leaveShiftToday) return { type: 'LEAVE', session: leaveShiftToday, title: leaveShiftToday.title, badge: 'APPROVED LEAVE', tone: 'info', cta: '', action: null, helper: 'Leave is approved for this shift. No clock-in is required.', live: false };
    if (nextUpcomingSession) {
      const isShift = nextUpcomingSession.kind === 'shift';
      const isToday = nextUpcomingSession.workDate === data.date;
      if (nextUpcomingSession.attendanceStatus === 'LEAVE') {
        return {
          type: 'LEAVE',
          session: nextUpcomingSession,
          title: nextUpcomingSession.title,
          badge: isToday ? 'LEAVE TODAY' : 'UPCOMING LEAVE',
          tone: 'info',
          cta: '',
          action: null,
          helper: isToday ? 'Leave is approved for this shift. No clock-in is required.' : `${fmtDate(nextUpcomingSession.workDate)} is approved leave. No clock-in is required.`,
          live: false,
        };
      }
      return {
        type: isShift ? 'UPCOMING_SHIFT' : 'UPCOMING_OVERTIME',
        session: nextUpcomingSession,
        title: nextUpcomingSession.title,
        badge: isShift ? (isToday ? 'SHIFT TODAY' : 'NEXT SHIFT') : (isToday ? 'OVERTIME TODAY' : 'NEXT OVERTIME'),
        tone: 'neutral',
        cta: 'Clock in',
        action: null,
        helper: `${isShift ? 'Shift' : 'Overtime'} opens ${isToday ? 'at' : `${fmtDate(nextUpcomingSession.workDate)} at`} ${fmtTime(nextUpcomingSession.start)}.`,
        live: false,
      };
    }
    if (data.holidays.some(holiday => holiday.date === data.date)) {
      const holiday = data.holidays.find(entry => entry.date === data.date);
      return { type: 'HOLIDAY', session: null, title: holiday?.name ?? 'Holiday', badge: 'PUBLIC HOLIDAY', tone: 'info', cta: 'No work scheduled', action: null, helper: 'Enjoy the day off.', live: false };
    }
    return { type: 'NO_WORK', session: null, title: "You're all caught up", badge: 'CLEAR DAY', tone: 'success', cta: '', action: null, helper: 'No shift or overtime scheduled. Your next assignment will appear here.', live: false };
  })();
  const visual = todayCardVisual(todayCard.type);
  const livePanelTone = todayCard.type === 'CLOCKED_IN_OVERTIME'
    ? { panel: 'border-amber-200/70 bg-amber-50/70', text: 'text-amber-700', track: 'bg-amber-200/70', bar: 'bg-amber-500' }
    : { panel: 'border-emerald-200/70 bg-emerald-50/70', text: 'text-emerald-700', track: 'bg-emerald-200/70', bar: 'bg-emerald-500' };
  const liveSession = todayCard.live ? todayCard.session : null;
  const liveClockInMs = liveSession?.clockInAt ? new Date(liveSession.clockInAt).getTime() : null;
  const liveStartMs = liveSession ? new Date(liveSession.start).getTime() : null;
  const liveEndMs = liveSession ? new Date(liveSession.end).getTime() : null;
  const liveElapsedMinutes = liveClockInMs ? Math.max(0, Math.floor((nowMs - liveClockInMs) / 60_000)) : 0;
  const liveTotalMinutes = liveStartMs && liveEndMs ? Math.max(1, Math.round((liveEndMs - liveStartMs) / 60_000)) : 0;
  const liveProgress = liveTotalMinutes > 0 ? Math.min(1, Math.max(0.02, liveElapsedMinutes / liveTotalMinutes)) : 0;
  const liveLateMinutes = liveClockInMs && liveStartMs && liveClockInMs > liveStartMs + 5 * 60_000
    ? Math.max(0, Math.floor((liveClockInMs - liveStartMs) / 60_000))
    : 0;
  const canVerify = Boolean(todayCard.action && todayCard.session && faceReady);
  const todayHistory = [...todayShiftSessions, ...todayOvertimeSessions]
    .filter(session => session.state === 'ended' || session.state === 'completed')
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  const name = data.employee.fullName;
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${data.date.slice(0, 7)}-01T12:00:00Z`));

  return (
    <div>
      <section className="animate-rise mb-4 flex flex-wrap items-start justify-between gap-3">
        <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-[-0.04em] text-slate-950 sm:text-3xl">
          {greeting()}, <span className="text-teal-700">{name.split(/\s+/)[0]}.</span>
        </h1>
        {onRefresh && <RefreshButton label="Refresh dashboard" isFetching={isRefreshing} onRefresh={onRefresh} />}
      </section>

      <section className="surface-solid mb-4 overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-900/[0.06] bg-gradient-to-r from-slate-50/60 to-white px-3 py-2.5 sm:px-4">
          <h2 className="text-[12px] font-bold tracking-tight text-slate-900">{monthLabel}</h2>
          <span className="text-[9px] font-medium text-slate-400">Monthly totals</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 p-2 sm:gap-2.5 sm:p-3">
          <StatCard label="Earned this month" mobileLabel="Earned" compact value={money(monthEarnings)} hint="Posted earnings for the current month" icon={<Coins size={16} />} tone="success" />
          <StatCard label="Paid this month" mobileLabel="Paid" compact value={money(monthPaid)} hint="Payments recorded this month" icon={<Wallet size={16} />} tone="info" />
          <StatCard label="Due this month" mobileLabel="Due" compact value={money(monthDue)} hint="Earned minus paid this month" icon={<Scale size={16} />} tone={monthDue > 0 ? 'warning' : 'success'} />
        </div>
      </section>

      <section className="surface-solid mb-4 overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-slate-900/[0.06] bg-gradient-to-r from-slate-50/60 to-white px-4 py-3.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-50 to-indigo-100/70 text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-200/60">
            <CalendarDays size={17} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[13px] font-bold tracking-tight text-slate-900">Today&apos;s work</h2>
              <Badge tone="neutral">{todayWorkCards.length} {todayWorkCards.length === 1 ? 'item' : 'items'}</Badge>
            </div>
            <p className="mt-0.5 truncate text-[10px] leading-4 text-slate-400">Overtime, holidays, off-days, and shifts in priority order</p>
          </div>
        </div>
        {todayWorkCards.length ? (
          <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
            {todayWorkCards.map((item, index) => {
              const visual = todayWorkCardVisual(item.kind);
              const isSession = item.kind === 'overtime' || item.kind === 'shift';
              const session = isSession ? item.session : null;
              const title = item.kind === 'holiday'
                ? item.title
                : item.kind === 'offday'
                  ? item.scope === 'premises' ? 'Premises off day' : 'Your off day'
                  : item.session.title;
              const label = item.kind === 'overtime' ? 'Overtime' : item.kind === 'holiday' ? 'Holiday' : item.kind === 'offday' ? 'Off day' : 'Shift';
              const detail = item.kind === 'holiday'
                ? `Organization holiday · ${fmtDate(data.date)}`
                : item.kind === 'offday'
                  ? item.scope === 'premises'
                    ? 'No regular shifts are scheduled at the premises today.'
                    : 'The premises is open, but no recurring shift is assigned to you today.'
                  : `${fmtTime(item.session.start)} – ${fmtTime(item.session.end)}`;
              const status = item.kind === 'holiday'
                ? 'Public holiday'
                : item.kind === 'offday'
                  ? item.scope === 'premises' ? 'Closed today' : 'Personal off day'
                  : item.session.attendanceStatus === 'LEAVE' ? 'Approved leave' : sessionStateLabel(item.session);
              const cardKey = session ? `${item.kind}-${session.id}` : item.kind;
              return (
                <article key={`${cardKey}-${index}`} className={`overflow-hidden rounded-xl border p-3.5 transition hover:-translate-y-0.5 hover:shadow-md ${visual.surface}`}>
                  <div className="flex items-start gap-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${visual.icon}`}>{visual.glyph}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={item.kind === 'overtime' ? 'warning' : item.kind === 'holiday' ? 'info' : item.kind === 'offday' ? 'neutral' : 'brand'}>{label}</Badge>
                        <Badge tone={item.kind === 'overtime' || item.kind === 'shift' ? sessionStateTone(item.session.state) : item.kind === 'holiday' ? 'info' : 'neutral'} dot>{status}</Badge>
                      </div>
                      <h3 className="mt-2 truncate text-[13px] font-bold text-slate-900">{title}</h3>
                      <p className="mt-1 text-[10.5px] font-medium text-slate-500">
                        {detail}
                        {session?.clockInAt ? ` · In ${fmtTime(session.clockInAt)}` : ''}
                        {session?.clockOutAt ? ` · Out ${fmtTime(session.clockOutAt)}` : ''}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="px-4 py-3 text-[11px] text-slate-400">No current or upcoming work scheduled today.</div>
        )}
      </section>

      <section className={`animate-rise relative mb-4 overflow-hidden rounded-[22px] border p-4 sm:p-5 ${visual.surface}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={todayCard.tone} dot={todayCard.live}>{todayCard.badge}</Badge>
          {todayCard.session && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/75 px-2.5 py-1 text-[10.5px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-900/[0.06]">
              <Clock3 size={12} />
              {todayCard.session.workDate !== data.date ? `${fmtDate(todayCard.session.workDate)} · ` : ''}
              {fmtTime(todayCard.session.start)} – {fmtTime(todayCard.session.end)}
            </span>
          )}
        </div>
        <div className="mt-3 flex items-start gap-3">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl shadow-sm ring-1 ring-inset ${visual.icon}`}>{visual.glyph}</span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.035em] text-slate-950 sm:text-2xl">{todayCard.title}</h2>
            {todayCard.type === 'LEAVE' && <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-700">Approved leave</p>}
          </div>
        </div>
        {todayCard.live && todayCard.session?.clockInAt && (
          <div className={`mt-3 rounded-xl border p-3 ${livePanelTone.panel}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
              <span className={`inline-flex items-center gap-1.5 ${livePanelTone.text}`}>
                <Check size={14} /> {todayCard.type === 'CLOCKED_IN_OVERTIME' ? 'Started at' : 'Clocked in at'} {fmtTime(todayCard.session.clockInAt)}
              </span>
              <span className={liveLateMinutes > 0 ? 'text-amber-600' : livePanelTone.text}>{liveLateMinutes > 0 ? `Late (+${liveLateMinutes}m)` : 'On time'}</span>
            </div>
            <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${livePanelTone.track}`}>
              <div className={`h-full rounded-full transition-all ${livePanelTone.bar}`} style={{ width: `${Math.round(liveProgress * 100)}%` }} />
            </div>
            <div className="mt-1 flex items-center justify-between text-[9.5px] font-medium text-slate-500">
              <span>Elapsed: {durationText(liveElapsedMinutes)}</span>
              <span>{Math.round(liveProgress * 100)}% completed</span>
            </div>
          </div>
        )}
        {todayCard.action && (
          <button
            type="button"
            disabled={!canVerify}
            onClick={() => {
              if (!todayCard.session || !todayCard.action) return;
              setClockTarget({ assignmentId: todayCard.session.id, verificationType: todayCard.action, shiftName: todayCard.session.title });
            }}
            className={`mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[12px] font-bold transition ${canVerify ? 'bg-teal-700 text-white shadow-[0_12px_24px_-16px_rgba(13,148,136,.9)] hover:bg-teal-600' : 'cursor-not-allowed bg-white/70 text-slate-400 ring-1 ring-inset ring-slate-900/[0.06]'}`}
          >
            <ScanFace size={16} /> {todayCard.cta}
          </button>
        )}
        {todayCard.helper && (
          <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-white/60 px-2.5 py-1.5 text-[10px] font-medium text-slate-500">
            <Info size={12} className="mt-0.5 shrink-0 text-teal-600" /><span>{todayCard.helper}</span>
          </div>
        )}
      </section>

      <section className="surface-solid mb-4 overflow-hidden">
        <SectionHeader title="Today's history" description="Sessions that already closed today" icon={<Clock3 size={17} />} actions={<Badge tone="neutral">{todayHistory.length}</Badge>} />
        {todayHistory.length ? (
          <div className="divide-y divide-slate-900/[0.05]">
            {todayHistory.map(session => {
              const leave = session.attendanceStatus === 'LEAVE';
              const completed = session.state === 'completed';
              const absent = !completed && !leave && session.kind === 'shift';
              const status = leave ? 'Leave' : completed ? 'Completed' : absent ? 'Absent' : 'Not completed';
              const tone: TodayTone = leave ? 'info' : completed ? 'success' : absent ? 'danger' : 'warning';
              return (
                <div key={`${session.kind}-${session.id}`} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ring-1 ring-inset ${session.kind === 'overtime' ? 'bg-amber-50 text-amber-700 ring-amber-200/70' : absent ? 'bg-rose-50 text-rose-600 ring-rose-200/70' : 'bg-emerald-50 text-emerald-600 ring-emerald-200/70'}`}>
                    {session.kind === 'overtime' ? <Timer size={16} /> : <CalendarDays size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="truncate text-[12.5px] font-semibold text-slate-900">{session.title}</span><Badge tone={tone} dot>{status}</Badge></div>
                    <div className="mt-0.5 text-[10.5px] text-slate-400">
                      {fmtTime(session.start)} – {fmtTime(session.end)}
                      {session.clockInAt ? ` · In ${fmtTime(session.clockInAt)}` : ' · No arrival recorded'}
                      {session.clockOutAt ? ` · Out ${fmtTime(session.clockOutAt)}` : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4"><Empty icon={<Clock3 size={21} />} title="No history yet today" detail="Completed or closed shifts and overtime will appear here." /></div>
        )}
      </section>

      {clockTarget && (
        <AttendanceVerificationDialog
          organisationId={organisationId}
          assignmentId={clockTarget.assignmentId}
          verificationType={clockTarget.verificationType}
          shiftName={clockTarget.shiftName}
          faceStatus={data.face.status}
          timeZone={data.premises.timezone}
          onClose={() => setClockTarget(null)}
          onRecorded={onRecorded}
          onOpenBiometricAssets={onOpenBiometricAssets}
        />
      )}
    </div>
  );
}
