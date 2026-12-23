export type User = { id: string; name: string | null; email: string; avatarUrl?: string | null };
export const EMPLOYEE_GENDER_OPTIONS = [
  { value: 'FEMALE', label: 'Female' },
  { value: 'MALE', label: 'Male' },
  { value: 'NON_BINARY', label: 'Non-binary' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
] as const;
export type EmployeeGender = (typeof EMPLOYEE_GENDER_OPTIONS)[number]['value'];
export type OvertimeStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type OvertimeAssignment = {
  id: string;
  organisationId: string;
  employeeId: string;
  workDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart: string | null;
  actualEnd: string | null;
  overtimePay: number;
  status: OvertimeStatus;
  notes: string | null;
  cancellationReason: string | null;
};
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type LeaveRequest = {
  id: string;
  organisationId: string;
  premisesId: string;
  premisesName: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  avatarUrl: string | null;
  shiftAssignmentId: string;
  shiftName: string;
  shiftHours: string;
  startTime: string | null;
  endTime: string | null;
  workDate: string;
  reason: string;
  status: LeaveStatus;
  requestedBy: string;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  reviewRemarks: string | null;
  createdAt: string;
  updatedAt: string;
};
export type UpcomingLeaveShift = {
  shiftAssignmentId: string;
  shiftName: string;
  workDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  startTime: string | null;
  endTime: string | null;
  premisesName: string;
  dayOfWeek: string;
  alreadyRequested: boolean;
};
export type Holiday = {
  id: string;
  date: string;
  name: string;
  createdAt: string;
  processedEmployeeCount: number;
  creditedAmountInr: number;
  processedAt: string | null;
};
export type EmployeeHoliday = { id: string; date: string; name: string };
export type FaceEnrollmentStatus = 'NOT_ENROLLED' | 'PENDING' | 'ENROLLED' | 'RE_ENROLLMENT_REQUIRED' | 'DISABLED';
export type AttendanceVerificationType = 'ARRIVAL' | 'DEPARTURE';
export type BlinkLivenessAttestation = { blinkDetected: boolean; method: 'BLINK_v1' };
export type AttendanceChallenge = {
  nonce: string;
  expiresAt: string;
  face: { status: FaceEnrollmentStatus; enrolledAt: string | null; lastVerifiedAt: string | null };
};
export type AttendanceClockResult = {
  attendance: {
    id: string;
    status: string | null;
    clockInAt: string | null;
    clockOutAt: string | null;
    workedMinutes: number | null;
    lateMinutes: number | null;
    earlyDepartureMinutes: number | null;
  };
  verification: { status: 'PASSED'; faceMatchScore: number; distanceMeters: number; workplaceStatus: 'WITHIN_RADIUS' };
};
export type Membership = { organisationId: string; role: 'OWNER' | 'EMPLOYEE'; organisationName: string; logoUrl: string | null };
export type Dashboard = {
  date: string; organisation: { id: string; name: string; logoUrl: string | null; registrationDate: string }; premises: { id: string; name: string; address: string; timezone: string; latitude: number; longitude: number; allowedRadiusMeters: number };
  summary: { employees: number; assigned: number; present: number; late: number; notArrived: number; monthlyEarnedInr: number; activeShifts: number };
  attendance: Array<{ assignmentId: string; employeeId: string; employeeName: string; avatarUrl: string | null; designation: string | null; shiftName: string; halfShiftThresholdMinutes: number; scheduledStart: string; scheduledEnd: string; attendanceStatus: string | null; clockInAt: string | null; clockOutAt: string | null; lateMinutes: number | null; finalizedAt: string | null }>;
};
export type SessionInfo = { user: User; memberships: Membership[] };
export type LoggedDevice = {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
};
export type GoogleWindow = Window & { google?: { accounts: { id: { initialize(options: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: 'popup' }): void; renderButton(element: HTMLElement, options: Record<string, string>): void } } } };
export type EmployeeDashboard = {
  date: string; employee: { id: string; employeeCode: string; fullName: string; email: string; phone: string | null; address: string | null; gender: EmployeeGender | null; designation: string | null; joiningDate: string | null };
  organisation: { id: string; name: string; logoUrl: string | null; owner: { name: string | null; email: string } }; premises: { id: string; name: string; address: string; timezone: string; latitude: number; longitude: number; allowedRadiusMeters: number }; summary: { monthlyEarnedInr: number; monthlyPaidInr: number; monthlyDueInr: number };
  face: { status: FaceEnrollmentStatus; enrolledAt: string | null; lastVerifiedAt: string | null };
  weeklyWorkdays: string[];
  premisesWorkdays: string[];
  payRules: {
    shifts: Array<{
      id: string;
      dayName: string;
      shiftName: string;
      startTime: string;
      endTime: string;
      fullShiftThresholdMinutes: number;
      halfShiftThresholdMinutes: number;
      presentPay: number;
      halfShiftPay: number;
      absentPay: number;
      leavePay: number;
    }>;
    holidayPayInr: number;
    offDayPayInr: number;
  };
  schedule: Array<{ assignmentId: string; workDate: string; shiftName: string; dayName: string; scheduledStart: string; scheduledEnd: string; expectedPayInr: number; attendanceStatus: string | null; clockInAt: string | null; clockOutAt: string | null; workedMinutes: number | null; earningAmountInr: number | null; finalizedAt: string | null }>;
  recentAttendance: Array<{ assignmentId: string; workDate: string; shiftName: string; scheduledStart: string; scheduledEnd: string; expectedPayInr: number; attendanceStatus: string | null; clockInAt: string | null; clockOutAt: string | null; workedMinutes: number | null; earningAmountInr: number | null; finalizedAt: string | null }>;
  recentEarnings: Array<{ id: string; earningDate: string; entryType: string; amountInr: number; description: string | null }>;
  holidays: EmployeeHoliday[];
};
export type EmployeeSalary = {
  month: string;
  summary: { earnedInr: number; paidInr: number; dueInr: number };
  overallSummary: { earnedInr: number; paidInr: number; dueInr: number };
  entries: Array<{ id: string; earningDate: string; entryType: string; sourceType: string; amountInr: number; description: string | null }>;
};
export type EmployeeAttendanceRecord = {
  eventType: 'SHIFT' | 'OVERTIME' | 'OFF_DAY' | 'HOLIDAY';
  assignmentId: string;
  workDate: string;
  shiftName: string;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  status: string;
  clockInAt: string | null;
  clockOutAt: string | null;
  workedMinutes: number | null;
  earningAmountInr: number | null;
  finalizedAt: string | null;
  reason: string | null;
};
export type EmployeeAttendanceHistory = {
  month: string;
  summary: {
    present: number;
    halfShift: number;
    absent: number;
    leave: number;
    offDays: { employee: number; premises: number };
    holidays: number;
    overtime: number;
    total: number;
  };
  records: EmployeeAttendanceRecord[];
};
