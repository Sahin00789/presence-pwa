import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Plus, UserPlus, UserRound, UserRoundCheck, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import { Badge, Empty, RefreshButton, SectionHeader } from '../../shared/Components';
import { SecondaryScreenHeaderActions, useSecondaryScreenHeader } from '../../shared/layouts/SecondaryScreenHeaderContext';
import type { Dashboard } from '../../../app/types';
import { EmployeeManagementCard } from '../components/EmployeeManagementCard';
import { MetricStrip, type Metric } from '../components/MetricStrip';
import { useEmployees } from '../hooks/useEmployees';
import { DeleteEmployeeDialog } from '../modals/DeleteEmployeeDialog';
import { EmployeeFormDialog, type EmployeeFormRecord } from '../modals/EmployeeFormDialog';
import { FaceEnrollmentDialog } from '../modals/FaceEnrollmentDialog';

export function OwnerWorkforceScreen({
  summary,
  todayAttendance,
  timeZone,
  today,
  onNavigate,
}: {
  summary?: Dashboard['summary'];
  todayAttendance?: Dashboard['attendance'];
  timeZone?: string;
  today?: string;
  onNavigate?: (section: string) => void;
}) {
  const queryClient = useQueryClient();
  const { query: employeesQuery, employees, loading } = useEmployees();
  const secondaryHeader = useSecondaryScreenHeader();
  const [editing, setEditing] = useState<EmployeeFormRecord | null | undefined>(undefined);
  const [faceEmployee, setFaceEmployee] = useState<EmployeeFormRecord | null>(null);
  const [deleteEmployee, setDeleteEmployee] = useState<EmployeeFormRecord | null>(null);

  const attendanceByEmployee = useMemo(
    () => new Map((todayAttendance ?? []).map(row => [row.employeeId, row] as const)),
    [todayAttendance],
  );

  async function toggleStatus(employee: EmployeeFormRecord) {
    try {
      await api(`/employees/${employee.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: employee.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }),
      });
      toast.success('Employee status updated.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.employees }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update employee status.');
    }
  }

  async function refreshAfterChange() {
    await Promise.all([
      employeesQuery.refetch(),
      queryClient.invalidateQueries({ queryKey: queryKeys.ownerDashboard }),
    ]);
  }

  const active = employees.filter(employee => employee.status === 'ACTIVE').length;
  const inactive = employees.length - active;
  const faceEnrolled = employees.filter(employee => employee.faceEnrollmentStatus === 'ENROLLED').length;
  const faceEnrolledRate = employees.length ? Math.round((faceEnrolled / employees.length) * 100) : 0;
  const monthPrefix = (today ?? new Date().toISOString().slice(0, 10)).slice(0, 7);
  const joinedThisMonth = employees.filter(employee => employee.joiningDate?.startsWith(monthPrefix)).length;

  // Workforce is where profiles are administered — so its summary is about
  // roster health, not today's arrivals (that lives on Employees).
  const metrics: Metric[] = !summary ? [] : [
    { label: 'Profiles', value: loading ? '—' : employees.length, icon: Users, tone: 'bg-gradient-to-br from-indigo-50 to-indigo-100/80 text-indigo-600 ring-indigo-200/60' },
    { label: 'Active', value: loading ? '—' : active, icon: UserRoundCheck, tone: 'bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-emerald-600 ring-emerald-200/60' },
    { label: 'Inactive', value: loading ? '—' : inactive, icon: UserRound, tone: 'bg-gradient-to-br from-slate-50 to-slate-100/80 text-slate-500 ring-slate-200/60' },
    { label: 'Joined this month', value: loading ? '—' : joinedThisMonth, icon: UserPlus, tone: 'bg-gradient-to-br from-amber-50 to-amber-100/80 text-amber-600 ring-amber-200/60' },
  ];

  return (
    <div className="w-full px-4 py-4 md:px-8">
      {secondaryHeader && (
        <SecondaryScreenHeaderActions>
          <RefreshButton label="Refresh employees" isFetching={employeesQuery.isFetching} onRefresh={() => void employeesQuery.refetch()} />
        </SecondaryScreenHeaderActions>
      )}
      {!secondaryHeader && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.045em] text-slate-950 sm:text-3xl">Workforce</h1>
          <div className="flex shrink-0 items-center gap-2">
            <RefreshButton label="Refresh employees" isFetching={employeesQuery.isFetching} onRefresh={() => void employeesQuery.refetch()} />
          </div>
        </div>
      )}

      {summary && <MetricStrip metrics={metrics} />}

      {summary && employees.length > 0 && (
        <section className="surface-solid mb-4 overflow-hidden">
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative grid h-14 w-14 place-items-center">
                <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#eef0fb" strokeWidth="3.5" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="url(#roster-ready)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={`${(faceEnrolledRate / 100) * 97.4} 97.4`}
                  />
                  <defs>
                    <linearGradient id="roster-ready" x1="0" y1="0" x2="1" y2="1">
                      <stop stopColor="#8b5cf6" />
                      <stop offset="1" stopColor="#6d28d9" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="absolute text-[11px] font-bold text-slate-800">{faceEnrolledRate}%</span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-500">Roster readiness</p>
                <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-slate-900">
                  {faceEnrolled} of {employees.length} face {employees.length === 1 ? 'profile' : 'profiles'} enrolled
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {employees.length - faceEnrolled > 0
                    ? `${employees.length - faceEnrolled} awaiting enrollment · ${inactive} inactive ${inactive === 1 ? 'profile' : 'profiles'}`
                    : `Every profile enrolled · ${inactive} inactive ${inactive === 1 ? 'profile' : 'profiles'}`}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => onNavigate?.('Employees')} className="btn-ghost h-9 px-3 text-[11px]">
                View directory <ArrowUpRight size={13} />
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="surface-solid overflow-hidden">
        <SectionHeader
          title="Manage workforce"
          description={`${employees.length} ${employees.length === 1 ? 'profile' : 'profiles'} · ${active} active`}
          icon={<Users size={17} />}
          actions={
            <>
              <Badge tone="brand">{employees.length} {employees.length === 1 ? 'person' : 'people'}</Badge>
              <button onClick={() => setEditing(null)} className="btn-primary h-8 px-3 text-[10px]"><Plus size={14} /> Add employee</button>
            </>
          }
        />
        {loading ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map(index => <div key={index} className="skeleton h-[260px] rounded-2xl" />)}
          </div>
        ) : employees.length ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {employees.map(employee => (
              <EmployeeManagementCard
                key={employee.id}
                employee={employee}
                todayShift={attendanceByEmployee.get(employee.id) ?? null}
                timeZone={timeZone}
                onFace={setFaceEmployee}
                onEdit={setEditing}
                onToggleStatus={employee => void toggleStatus(employee)}
                onDelete={setDeleteEmployee}
              />
            ))}
          </div>
        ) : (
          <div className="p-4">
            <Empty
              icon={<UserRound size={21} />}
              title="No employees yet"
              detail="Add an employee to start assigning shifts."
              action={(
                <button onClick={() => setEditing(null)} className="btn-primary mt-1 h-10 px-4 text-xs">
                  <Plus size={15} /> Add employee
                </button>
              )}
            />
          </div>
        )}
      </section>

      {editing !== undefined && <EmployeeFormDialog employee={editing} onClose={() => setEditing(undefined)} onSaved={refreshAfterChange} />}
      {faceEmployee && (
        <FaceEnrollmentDialog
          employee={faceEmployee}
          onClose={() => setFaceEmployee(null)}
          onEnrolled={refreshAfterChange}
          onOpenBiometricAssets={onNavigate
            ? () => {
              setFaceEmployee(null);
              onNavigate('Biometric assets');
            }
            : undefined}
        />
      )}
      {deleteEmployee && (
        <DeleteEmployeeDialog
          employee={deleteEmployee}
          onClose={() => setDeleteEmployee(null)}
          onDeleted={refreshAfterChange}
        />
      )}
    </div>
  );
}
