import type { LeaveStatus } from '../../app/types';

export const leaveStatusLabel: Record<LeaveStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export function leaveStatusTone(status: LeaveStatus): 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' {
  switch (status) {
    case 'PENDING':
      return 'warning';
    case 'APPROVED':
      return 'success';
    case 'REJECTED':
      return 'danger';
    case 'CANCELLED':
      return 'neutral';
    default:
      return 'info';
  }
}

export function leaveStatusDot(status: LeaveStatus) {
  return status === 'PENDING';
}

export function formatLeaveDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
}
