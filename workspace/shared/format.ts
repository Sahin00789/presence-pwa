import { EMPLOYEE_GENDER_OPTIONS, type EmployeeGender } from '../../app/types';

export const money = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
export const employeeGenderLabel = (gender: EmployeeGender | null | undefined) =>
  EMPLOYEE_GENDER_OPTIONS.find(option => option.value === gender)?.label ?? 'Not specified';
