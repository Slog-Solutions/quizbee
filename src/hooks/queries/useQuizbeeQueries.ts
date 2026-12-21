import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../utils/api';
import { Resource, Course, ClassItem, AssignmentItem, Report, User, Session } from '../../types';

export function useResourcesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['resources'],
    enabled,
    queryFn: async () => {
      const { ok, data } = await apiRequest<Resource[]>('/api/resources');
      return ok && Array.isArray(data) ? data : [];
    },
  });
}

export function useCoursesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['courses'],
    enabled,
    queryFn: async () => {
      const { ok, data } = await apiRequest<Course[]>('/api/courses');
      return ok && Array.isArray(data) ? data : [];
    },
  });
}

export function useClassesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['classes'],
    enabled,
    queryFn: async () => {
      const { ok, data } = await apiRequest<ClassItem[]>('/api/classes');
      return ok && Array.isArray(data) ? data : [];
    },
  });
}

export function useAssignmentsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['assignments'],
    enabled,
    queryFn: async () => {
      const { ok, data } = await apiRequest<AssignmentItem[]>('/api/assignments');
      return ok && Array.isArray(data) ? data : [];
    },
  });
}

export function useReportsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['reports'],
    enabled,
    queryFn: async () => {
      const { ok, data } = await apiRequest<Report[]>('/api/reports');
      return ok && Array.isArray(data) ? data : [];
    },
  });
}

export function useUsersQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['users'],
    enabled,
    queryFn: async () => {
      const { ok, data } = await apiRequest<User[]>('/api/auth/users');
      return ok && Array.isArray(data) ? data : [];
    },
  });
}

export function useSessionsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['sessions'],
    enabled,
    queryFn: async () => {
      const { ok, data } = await apiRequest<Session[]>('/api/sessions');
      return ok && Array.isArray(data) ? data : [];
    },
  });
}

export { useQueryClient };
