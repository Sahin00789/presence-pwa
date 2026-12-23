import type { EmployeeDashboard, OvertimeAssignment } from '../../app/types';

export type SessionKind = 'shift' | 'overtime';

/**
 * `live`     - employee is actually clocked in (shift) or status IN_PROGRESS (overtime)
 * `current`  - the scheduled window contains "now" but the session has not started yet
 * `upcoming` - the session starts later
 * `ended`    - the scheduled window passed without the session being completed
 * `completed`- the shift was clocked out / overtime was completed
 * `cancelled`- overtime was cancelled
 */
export type SessionState = 'live' | 'current' | 'upcoming' | 'ended' | 'completed' | 'cancelled';

export type ShiftSessionRow = Pick<
  EmployeeDashboard['schedule'][number],
  'assignmentId' | 'workDate' | 'shiftName' | 'scheduledStart' | 'scheduledEnd' | 'expectedPayInr' | 'attendanceStatus' | 'clockInAt' | 'clockOutAt' | 'earningAmountInr'
>;

export type EmployeeSession = {
  id: string;
  kind: SessionKind;
  title: string;
  workDate: string;
  start: string;
  end: string;
  state: SessionState;
  pay: number | null;
  notes: string | null;
  attendanceStatus: string | null;
  clockInAt: string | null;
  clockOutAt: string | null;
  earningAmountInr: number | null;
};

/**
 * Priority chart for the Attendance "current session" card.
 *
 * The first matching scenario wins. This mirrors the Android clock-in tab:
 * live shift -> live overtime -> running shift -> running overtime ->
 * upcoming/ended sessions for today -> next future session -> holiday -> none.
 */
export const SESSION_PRIORITY = [
  { key: 'live-shift', label: 'Shift time now · arrived' },
  { key: 'live-overtime', label: 'Overtime time now · started' },
  { key: 'current-shift', label: 'Shift time now · arrival not marked' },
  { key: 'current-overtime', label: 'Overtime time now · not started' },
  { key: 'today-shift', label: 'Upcoming shift today' },
  { key: 'today-overtime', label: 'Upcoming overtime today' },
  { key: 'ended-shift', label: 'Shift window ended today' },
  { key: 'ended-overtime', label: 'Overtime window ended today' },
  { key: 'next-shift', label: 'Next shift' },
  { key: 'next-overtime', label: 'Next overtime' },
  { key: 'holiday', label: 'Holiday' },
  { key: 'none', label: 'No work scheduled' },
] as const;

export type SessionPriorityKey = (typeof SESSION_PRIORITY)[number]['key'];
export type SessionPriority = { key: SessionPriorityKey; label: string; rank: number };

export function sessionPriority(key: SessionPriorityKey): SessionPriority {
  const index = SESSION_PRIORITY.findIndex(entry => entry.key === key);
  const entry = SESSION_PRIORITY[index] ?? SESSION_PRIORITY[SESSION_PRIORITY.length - 1];
  return { key: entry.key, label: entry.label, rank: index + 1 };
}

function shiftState(row: ShiftSessionRow, nowMs: number): SessionState {
  if (row.clockInAt && !row.clockOutAt) return 'live';
  if (row.clockOutAt) return 'completed';
  const start = new Date(row.scheduledStart).getTime();
  const end = new Date(row.scheduledEnd).getTime();
  if (nowMs < start) return 'upcoming';
  if (nowMs < end) return 'current';
  return 'ended';
}

function overtimeState(row: OvertimeAssignment, nowMs: number): SessionState {
  if (row.status === 'CANCELLED') return 'cancelled';
  if (row.status === 'COMPLETED') return 'completed';
  if (row.status === 'IN_PROGRESS') return 'live';
  const start = new Date(row.scheduledStart).getTime();
  const end = new Date(row.scheduledEnd).getTime();
  if (nowMs < start) return 'upcoming';
  if (nowMs < end) return 'current';
  return 'ended';
}

function startMs(session: EmployeeSession) {
  return new Date(session.start).getTime();
}

export function sortSessions(sessions: EmployeeSession[]) {
  return [...sessions].sort((a, b) => {
    const delta = startMs(a) - startMs(b);
    if (delta !== 0) return delta;
    return a.kind === b.kind ? 0 : a.kind === 'shift' ? -1 : 1;
  });
}

export function buildEmployeeSessions(
  schedule: ShiftSessionRow[],
  overtime: OvertimeAssignment[],
  today: string,
  nowMs: number,
): EmployeeSession[] {
  const shifts: EmployeeSession[] = schedule.map(row => ({
    id: row.assignmentId,
    kind: 'shift',
    title: row.shiftName,
    workDate: row.workDate,
    start: row.scheduledStart,
    end: row.scheduledEnd,
    state: shiftState(row, nowMs),
    pay: row.earningAmountInr ?? row.expectedPayInr,
    notes: null,
    attendanceStatus: row.attendanceStatus,
    clockInAt: row.clockInAt,
    clockOutAt: row.clockOutAt,
    earningAmountInr: row.earningAmountInr,
  }));

  const overtimeSessions: EmployeeSession[] = overtime
    .filter(row => row.status !== 'CANCELLED' && (row.workDate >= today || row.status === 'IN_PROGRESS'))
    .map(row => ({
      id: row.id,
      kind: 'overtime',
      title: row.notes?.trim() || 'Overtime',
      workDate: row.workDate,
      start: row.scheduledStart,
      end: row.scheduledEnd,
      state: overtimeState(row, nowMs),
      pay: row.overtimePay,
      notes: row.notes,
      attendanceStatus: null,
      clockInAt: row.actualStart,
      clockOutAt: row.actualEnd,
      earningAmountInr: null,
    }));

  return sortSessions([...shifts, ...overtimeSessions]);
}

export type SessionResolution = {
  session: EmployeeSession | null;
  priority: SessionPriority;
  holidayName: string | null;
};

export function resolveSessionPriority(
  sessions: EmployeeSession[],
  today: string,
  holidayName: string | null,
): SessionResolution {
  const ordered = sortSessions(sessions);
  const first = (predicate: (session: EmployeeSession) => boolean) => ordered.find(predicate) ?? null;
  const isKind = (kind: SessionKind) => (session: EmployeeSession) => session.kind === kind;

  const matches: Array<[SessionPriorityKey, EmployeeSession | null]> = [
    ['live-shift', first(session => isKind('shift')(session) && session.state === 'live')],
    ['live-overtime', first(session => isKind('overtime')(session) && session.state === 'live')],
    ['current-shift', first(session => isKind('shift')(session) && session.state === 'current')],
    ['current-overtime', first(session => isKind('overtime')(session) && session.state === 'current')],
    ['today-shift', first(session => isKind('shift')(session) && session.workDate === today && session.state === 'upcoming')],
    ['today-overtime', first(session => isKind('overtime')(session) && session.workDate === today && session.state === 'upcoming')],
    ['ended-shift', first(session => isKind('shift')(session) && session.workDate === today && session.state === 'ended')],
    ['ended-overtime', first(session => isKind('overtime')(session) && session.workDate === today && session.state === 'ended')],
    ['next-shift', first(session => isKind('shift')(session) && session.workDate > today && session.state === 'upcoming')],
    ['next-overtime', first(session => isKind('overtime')(session) && session.workDate > today && session.state === 'upcoming')],
  ];

  for (const [key, session] of matches) {
    if (session) return { session, priority: sessionPriority(key), holidayName };
  }

  if (holidayName) return { session: null, priority: sessionPriority('holiday'), holidayName };
  return { session: null, priority: sessionPriority('none'), holidayName };
}

export function sessionStateLabel(session: EmployeeSession) {
  switch (session.state) {
    case 'live':
      return session.kind === 'overtime' ? 'On overtime' : 'On shift';
    case 'current':
      return session.kind === 'overtime' ? 'Awaiting start' : 'Awaiting clock-in';
    case 'upcoming':
      return 'Upcoming';
    case 'ended':
      return 'Window ended';
    case 'completed':
      return 'Completed';
    default:
      return 'Cancelled';
  }
}

/**
 * Explains a shift/overtime state in the Attendance card, making the
 * "window is open" vs "arrival is marked" distinction explicit.
 */
export function sessionStateDetail(session: EmployeeSession, formatClock: (iso: string) => string) {
  switch (session.state) {
    case 'live':
      return session.clockInAt
        ? `${session.kind === 'overtime' ? 'Started' : 'Arrived'} at ${formatClock(session.clockInAt)}`
        : session.kind === 'overtime' ? 'Session started' : 'Arrival marked';
    case 'current':
      return session.kind === 'overtime'
        ? 'Scheduled window is open · not started yet'
        : 'Scheduled window is open · arrival not marked yet';
    case 'upcoming':
      return 'Not started yet';
    case 'ended':
      return session.kind === 'overtime'
        ? 'Window closed · not completed'
        : 'Window closed · no clock-out recorded';
    case 'completed':
      return 'Session completed';
    default:
      return 'Session cancelled';
  }
}

export function sessionStateTone(state: SessionState): 'brand' | 'warning' | 'info' | 'success' | 'neutral' | 'danger' {
  switch (state) {
    case 'live':
      return 'brand';
    case 'current':
      return 'warning';
    case 'upcoming':
      return 'info';
    case 'completed':
      return 'success';
    case 'cancelled':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function durationText(minutes: number) {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  if (hours < 24) return rest ? `${hours}h ${rest}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours ? `${days}d ${remainingHours}h` : `${days}d`;
}

export function sessionRelativeText(session: EmployeeSession, nowMs: number) {
  const start = new Date(session.start).getTime();
  const end = new Date(session.end).getTime();
  switch (session.state) {
    case 'live': {
      const since = session.clockInAt ? new Date(session.clockInAt).getTime() : start;
      return `Started ${durationText((nowMs - since) / 60_000)} ago`;
    }
    case 'current':
      return `Ends in ${durationText((end - nowMs) / 60_000)}`;
    case 'upcoming':
      return `Starts in ${durationText((start - nowMs) / 60_000)}`;
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Window closed';
  }
}
