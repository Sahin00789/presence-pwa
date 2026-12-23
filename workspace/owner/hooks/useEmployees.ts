import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import { queryKeys } from '../../../api/queryClient';
import type { EmployeeFormRecord } from '../modals/EmployeeFormDialog';

export function useEmployees() {
  const query = useQuery({
    queryKey: queryKeys.employees,
    queryFn: () => api<EmployeeFormRecord[]>('/employees'),
  });

  useEffect(() => {
    if (query.error) {
      toast.error(query.error instanceof Error ? query.error.message : 'Could not load employees.');
    }
  }, [query.error]);

  return {
    query,
    employees: query.data ?? [],
    loading: query.isLoading,
  };
}
