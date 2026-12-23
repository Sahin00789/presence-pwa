import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { apiBaseUrl, getAccessToken, getClientInstanceId, restoreSession } from './client';
import { queryKeys } from './queryClient';

const ownerAttendance: readonly unknown[] = ['owner', 'attendance'];
const ownerEmployees: readonly unknown[] = ['owner', 'employees'];
const ownerPayrollPending: readonly unknown[] = ['owner', 'payroll', 'pending'];
const employeeWorkspace: readonly unknown[] = ['employee'];

/**
 * Every topic invalidates the views that actually read the changed data, on both
 * the owner and employee side. The employee workspace prefix intentionally covers
 * dashboard, salary, attendance, overtime, leave and shift schedules.
 */
const topicQueries: Record<string, readonly (readonly unknown[])[]> = {
  employees: [queryKeys.employees, ownerEmployees, queryKeys.ownerDashboard, ownerAttendance, ownerPayrollPending, queryKeys.ownerLeave, queryKeys.ownerEarnings, employeeWorkspace],
  shifts: [queryKeys.shifts, queryKeys.employees, queryKeys.ownerDashboard, ownerAttendance, employeeWorkspace],
  assignments: [queryKeys.employees, queryKeys.ownerDashboard, ownerAttendance, ownerPayrollPending, queryKeys.ownerEarnings, queryKeys.overtime, queryKeys.holidays, employeeWorkspace],
  earnings: [queryKeys.ownerEarnings, queryKeys.employees, queryKeys.ownerDashboard, ownerAttendance, ownerPayrollPending, employeeWorkspace],
  attendance: [ownerAttendance, queryKeys.ownerDashboard, queryKeys.employees, queryKeys.ownerEarnings, ownerPayrollPending, queryKeys.overtime, employeeWorkspace],
  holidays: [queryKeys.holidays, queryKeys.ownerDashboard, queryKeys.ownerEarnings, ownerAttendance, ownerPayrollPending, employeeWorkspace],
  overtime: [queryKeys.overtime, queryKeys.employees, queryKeys.ownerDashboard, queryKeys.ownerEarnings, ownerAttendance, ownerPayrollPending, employeeWorkspace],
  leave: [queryKeys.ownerLeave, queryKeys.employees, queryKeys.ownerDashboard, queryKeys.ownerEarnings, ownerAttendance, ownerPayrollPending, employeeWorkspace],
  branding: [queryKeys.ownerDashboard, queryKeys.ownerLeave, queryKeys.ownerEarnings, queryKeys.employees, ownerAttendance, employeeWorkspace],
};

const topicMessages: Record<string, string> = {
  employees: 'Employee details updated.',
  shifts: 'Shift definitions updated.',
  assignments: 'Shift assignments updated.',
  earnings: 'Earnings updated.',
  attendance: 'Attendance updated.',
  holidays: 'Holiday calendar updated.',
  overtime: 'Overtime updated.',
  leave: 'Leave requests updated.',
  branding: 'Workspace details updated.',
};

const allRealtimeQueries = [...new Map(
  Object.values(topicQueries)
    .flat()
    .map(key => [JSON.stringify(key), key] as const),
).values()];

function realtimeUrl() {
  const url = new URL(apiBaseUrl, window.location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = `${url.pathname.replace(/\/$/, '')}/realtime`;
  url.search = '';
  url.hash = '';
  return url.toString();
}

export function useRealtimeUpdates(
  enabled: boolean,
  organisationId: string | null,
  onSessionExpired: () => void,
) {
  const queryClient = useQueryClient();
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  useEffect(() => {
    if (!enabled || !organisationId) return;
    let disposed = false;
    let socket: WebSocket | undefined;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let tokenRefreshTimer: ReturnType<typeof setTimeout> | undefined;
    let reconnectAttempt = 0;
    let refreshingSession = false;
    let connectedBefore = false;
    let disconnectedAt: number | null = null;

    const scheduleReconnect = () => {
      if (disposed) return;
      const delay = Math.min(1000 * 2 ** reconnectAttempt, 30_000);
      reconnectAttempt += 1;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => {
        refreshingSession = false;
        connect(true);
      }, delay);
    };

    const connect = (refreshFirst = false) => {
      if (disposed) return;
      if (socket && socket.readyState !== WebSocket.CLOSED) return;
      const start = async () => {
        if (refreshFirst) {
          const restored = await restoreSession();
          if (disposed) return;
          if (restored === 'unauthorized') {
            onSessionExpiredRef.current();
            return;
          }
          if (restored === 'offline') {
            // The device or API may simply be unreachable. Keep the user signed in
            // and retry once the connection returns.
            scheduleReconnect();
            return;
          }
        }
        const accessToken = getAccessToken();
        if (disposed || !accessToken) return;
        socket = new WebSocket(realtimeUrl());
        socket.onopen = () => {
          reconnectAttempt = 0;
          socket?.send(JSON.stringify({
            type: 'authenticate',
            accessToken,
            clientId: getClientInstanceId(),
            organisationId,
          }));
        };
        socket.onmessage = event => {
          let message: { type?: string; topics?: unknown; source?: unknown; silent?: unknown };
          try {
            message = JSON.parse(String(event.data)) as { type?: string; topics?: unknown; source?: unknown; silent?: unknown };
          } catch {
            return;
          }
          if (message.type === 'auth.ready') {
            if (connectedBefore) {
              // A reconnect may have missed events while the socket was offline.
              for (const queryKey of allRealtimeQueries) {
                void queryClient.invalidateQueries({ queryKey, refetchType: 'all' });
              }
              if (disconnectedAt && Date.now() - disconnectedAt > 10_000) {
                toast.success('Reconnected. Workspace refreshed.', { id: 'realtime-reconnect' });
              }
            }
            connectedBefore = true;
            disconnectedAt = null;
            tokenRefreshTimer = setTimeout(() => socket?.close(4000, 'Refresh session'), 10 * 60_000);
            return;
          }
          if (message.type === 'auth.failed') {
            if (!refreshingSession) {
              refreshingSession = true;
              socket?.close(4001, 'Refresh session');
            }
            return;
          }
          if (message.type !== 'data.updated' || !Array.isArray(message.topics)) return;
          const invalidations = new Map<string, readonly unknown[]>();
          const topics = message.topics.filter((topic): topic is string => typeof topic === 'string');
          for (const topic of topics) {
            for (const key of topicQueries[topic] ?? []) invalidations.set(JSON.stringify(key), key);
          }
          if (!invalidations.size) return;
          for (const queryKey of invalidations.values()) {
            void queryClient.invalidateQueries({ queryKey, refetchType: 'all' });
          }
          if (message.source === true || message.silent === true) return;
          const primaryTopic = topics.find(topic => topicMessages[topic]);
          const text = (primaryTopic ? topicMessages[primaryTopic] : undefined) ?? 'Workspace updated with the latest changes.';
          toast.success(text, { id: `realtime-${primaryTopic ?? 'workspace'}` });
        };
        socket.onclose = () => {
          if (tokenRefreshTimer) clearTimeout(tokenRefreshTimer);
          if (disposed) return;
          disconnectedAt ??= Date.now();
          scheduleReconnect();
        };
        socket.onerror = () => socket?.close();
      };
      void start().catch(() => {
        // Network failures are transient; retry instead of signing the user out.
        // Only an explicit auth rejection ends the session.
        if (!disposed) scheduleReconnect();
      });
    };

    const handleOnline = () => {
      if (disposed) return;
      reconnectAttempt = 0;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      connect(true);
    };

    connect();
    window.addEventListener('online', handleOnline);
    return () => {
      disposed = true;
      window.removeEventListener('online', handleOnline);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (tokenRefreshTimer) clearTimeout(tokenRefreshTimer);
      socket?.close(1000, 'Session ended');
    };
  }, [enabled, organisationId, queryClient]);
}
