import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 0,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

export const queryKeys = {
  ownerDashboard: ['owner', 'dashboard'] as const,
  employees: ['employees'] as const,
  shifts: ['shifts'] as const,
  holidays: ['holidays'] as const,
  overtime: ['overtime'] as const,
  employeeOvertime: ['employee', 'overtime'] as const,
  employeeSalary: (organisationId: string, month: string) => ['employee', 'salary', organisationId, month] as const,
  employeeAttendance: (organisationId: string, month: string) => ['employee', 'attendance', organisationId, month] as const,
  employeeLeave: ['employee', 'leave'] as const,
  employeeLeaveUpcoming: (organisationId: string, days: number) => ['employee', 'leave', 'upcoming', organisationId, days] as const,
  ownerLeave: ['owner', 'leave'] as const,
  ownerEarnings: ['owner', 'earnings'] as const,
  ownerEmployeeEarnings: (employeeId: string) => ['owner', 'earnings', 'employee', employeeId] as const,
  ownerEmployeeMonthStats: (employeeId: string, month: string) => ['owner', 'attendance', 'month-stats', employeeId, month] as const,
  ownerEmployeeAttendance: (employeeId: string, month: string) => ['owner', 'attendance', 'employee', employeeId, month] as const,
  ownerAttendance: (date: string) => ['owner', 'attendance', date] as const,
  employeeDashboard: (organisationId: string) => ['employee', 'dashboard', organisationId] as const,
  ownerEmployeeFace: (employeeId: string) => ['owner', 'employees', employeeId, 'face'] as const,
  employeeShiftAssignments: (employeeId: string, from: string, to: string) =>
    ['employee', employeeId, 'shift-assignments', from, to] as const,
  employeeShiftSchedules: (employeeId: string) =>
    ['employee', employeeId, 'shift-schedules'] as const,
  loggedDevices: ['auth', 'sessions'] as const,
};
