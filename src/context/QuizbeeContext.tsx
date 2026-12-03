import React, { createContext, useContext, useMemo } from 'react';
import {
  User,
  UserRole,
  Resource,
  Course,
  Group,
  Session,
  Report,
  RoleplayScenario,
  SubmissionResponse,
} from '../types';
import type { Permission } from '../../shared/permissions';
import { INITIAL_ROLEPLAYS } from '../data/mockData';
import { apiRequest } from '../utils/api';
import { ToastProvider, ToastMessage, useToast } from './ToastContext';
import { AuthProvider, useAuth, type RegisterPayload } from './AuthContext';
import { LiveProvider, useLive } from './LiveContext';
import {
  useResourcesQuery,
  useCoursesQuery,
  useGroupsQuery,
  useReportsQuery,
  useUsersQuery,
  useSessionsQuery,
  useQueryClient,
} from '../hooks/queries/useQuizbeeQueries';

export type { ToastMessage };

interface QuizbeeContextType {
  currentUser: User | null;
  token: string | null;
  permissions: readonly Permission[];
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string; rolePortal?: string }>;
  register: (payload: RegisterPayload) => Promise<{ success: boolean; error?: string; rolePortal?: string }>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => void;
  updateCurrentUser: (userData: Partial<User>) => void;
  allUsers: User[];
  updateUserRole: (userId: string, newRole: UserRole) => Promise<void>;
  hasRole: (allowed: UserRole[]) => boolean;

  resources: Resource[];
  getResource: (id: string) => Resource | undefined;
  addResource: (resource: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Resource | null>;
  updateResource: (id: string, updates: Partial<Resource>) => Promise<void>;
  deleteResource: (id: string) => Promise<void>;
  duplicateResource: (id: string) => Promise<Resource | null>;

  courses: Course[];
  getCourse: (id: string) => Course | undefined;
  addCourse: (course: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Course | null>;
  updateCourse: (id: string, updates: Partial<Course>) => Promise<void>;

  groups: Group[];
  getGroup: (id: string) => Group | undefined;
  addGroup: (group: Omit<Group, 'id' | 'createdAt' | 'memberCount' | 'members'>) => Promise<Group | null>;
  addMemberToGroup: (groupId: string, member: { name: string; email: string; role: string }) => Promise<void>;
  importMembersToGroup: (groupId: string, members: { name: string; email: string; role: string }[]) => Promise<void>;

  sessions: Record<string, Session>;
  getSession: (joinCodeOrId: string) => Session | undefined;
  fetchSessionByCode: (code: string) => Promise<(Session & { resource?: Resource }) | null>;
  createSession: (resourceId: string, mode: Session['mode'], settings?: Partial<Session['settings']>) => Promise<Session>;
  startSelfPlaySession: (
    resourceId: string,
    avatar?: string,
    assignmentId?: string
  ) => Promise<{ session: Session; participantId: string; playerToken: string; resource?: Resource }>;
  completeSelfPlaySession: (joinCode: string) => Promise<Report | null>;
  joinSession: (
    joinCode: string,
    participantName: string,
    avatar?: string
  ) => Promise<{ session: Session; participantId: string; playerToken: string } | null>;
  submitAnswer: (
    joinCode: string,
    participantId: string,
    questionId: string,
    selectedOptionIds: string[],
    textAnswer?: string,
    response?: SubmissionResponse
  ) => Promise<{ isCorrect?: boolean; pointsEarned?: number; needsManualGrading?: boolean } | null>;
  startSession: (joinCode: string) => Promise<void>;
  advanceSessionQuestion: (joinCode: string, totalQuestions?: number) => Promise<void>;
  toggleRevealAnswers: (joinCode: string) => Promise<void>;
  toggleLeaderboard: (joinCode: string) => void;
  endSession: (joinCode: string) => Promise<Report | null>;

  reports: Report[];
  getReport: (id: string) => Report | undefined;

  roleplayScenarios: RoleplayScenario[];
  getRoleplayScenario: (id: string) => RoleplayScenario | undefined;

  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;

  resetDemoData: () => void;
}

const QuizbeeContext = createContext<QuizbeeContextType | undefined>(undefined);

const QuizbeeFacadeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const toast = useToast();
  const live = useLive();
  const queryClient = useQueryClient();

  const canListUsers =
    auth.isAuthenticated &&
    Boolean(
      auth.currentUser &&
        ['admin', 'manager', 'school_admin', 'district_admin'].includes(auth.currentUser.role)
    );

  const resourcesQuery = useResourcesQuery(auth.isAuthenticated);
  const coursesQuery = useCoursesQuery(auth.isAuthenticated);
  const groupsQuery = useGroupsQuery(auth.isAuthenticated);
  const reportsQuery = useReportsQuery(auth.isAuthenticated);
  const usersQuery = useUsersQuery(canListUsers);
  const sessionsQuery = useSessionsQuery(auth.isAuthenticated);

  const resources = resourcesQuery.data || [];
  const courses = coursesQuery.data || [];
  const groups = groupsQuery.data || [];
  const reports = reportsQuery.data || [];
  const allUsers = usersQuery.data || [];
  const roleplayScenarios = INITIAL_ROLEPLAYS;

  const sessions = useMemo(() => {
    const merged: Record<string, Session> = {};
    for (const s of sessionsQuery.data || []) {
      if (s?.joinCode) merged[s.joinCode] = s;
    }
    for (const [code, s] of Object.entries(live.sessions)) {
      merged[code] = s;
    }
    return merged;
  }, [sessionsQuery.data, live.sessions]);

  const switchRole = (_role: UserRole) => {
    toast.addToast({
      type: 'info',
      title: 'Role Switching Requires Authentication',
      message: 'Please sign in with the target role account or ask an Admin to update RBAC assignments.',
    });
  };

  const updateUserRole = async (userId: string, newRole: UserRole) => {
    const { ok, data } = await apiRequest<{ success?: boolean; user?: User; error?: string }>(
      `/api/auth/users/${userId}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ newRole }),
      }
    );

    if (ok && data?.user) {
      queryClient.setQueryData<User[]>(['users'], (prev = []) =>
        prev.map((u) => (u.id === userId ? data.user! : u))
      );
      toast.addToast({
        type: 'success',
        title: 'User Role Updated',
        message: `Assigned ${newRole.toUpperCase()} access.`,
      });
    } else {
      toast.addToast({
        type: 'error',
        title: 'Role Update Failed',
        message: data?.error || 'Could not update role.',
      });
    }
  };

  const getResource = (id: string) => {
    const fromLibrary = resources.find((r) => r.id === id);
    if (fromLibrary) return fromLibrary;

    for (const s of Object.values(sessions)) {
      const embedded = (s as Session & { resource?: Resource }).resource;
      if (embedded && embedded.id === id) return embedded;
    }
    return undefined;
  };

  const addResource = async (
    resData: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Resource | null> => {
    const { ok, data } = await apiRequest<Resource>('/api/resources', {
      method: 'POST',
      body: JSON.stringify(resData),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Resource[]>(['resources'], (prev = []) => [data, ...prev]);
      toast.addToast({ type: 'success', title: 'Created!', message: `"${data.title}" saved to library.` });
      return data;
    }
    toast.addToast({ type: 'error', title: 'Save Failed', message: 'Could not create resource.' });
    return null;
  };

  const updateResource = async (id: string, updates: Partial<Resource>) => {
    const { ok, data } = await apiRequest<Resource>(`/api/resources/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Resource[]>(['resources'], (prev = []) =>
        prev.map((r) => (r.id === id ? data : r))
      );
    } else {
      toast.addToast({ type: 'error', title: 'Update Failed', message: 'Could not update resource.' });
    }
  };

  const deleteResource = async (id: string) => {
    const { ok } = await apiRequest(`/api/resources/${id}`, { method: 'DELETE' });
    if (ok) {
      queryClient.setQueryData<Resource[]>(['resources'], (prev = []) => prev.filter((r) => r.id !== id));
      toast.addToast({ type: 'info', title: 'Resource Deleted', message: 'Removed from library.' });
    } else {
      toast.addToast({ type: 'error', title: 'Delete Failed', message: 'Could not delete resource.' });
    }
  };

  const duplicateResource = async (id: string): Promise<Resource | null> => {
    const source = getResource(id);
    if (!source) return null;
    const { id: _oldId, createdAt: _c, updatedAt: _u, ...rest } = source;
    return addResource({
      ...rest,
      title: `${source.title} (Copy)`,
      status: 'draft',
    });
  };

  const getCourse = (id: string) => courses.find((c) => c.id === id);

  const addCourse = async (
    courseData: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Course | null> => {
    const { ok, data } = await apiRequest<Course>('/api/courses', {
      method: 'POST',
      body: JSON.stringify(courseData),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Course[]>(['courses'], (prev = []) => [data, ...prev]);
      toast.addToast({ type: 'success', title: 'Course Created', message: data.title });
      return data;
    }
    toast.addToast({ type: 'error', title: 'Course Creation Failed' });
    return null;
  };

  const updateCourse = async (id: string, updates: Partial<Course>) => {
    const { ok, data } = await apiRequest<Course>(`/api/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Course[]>(['courses'], (prev = []) =>
        prev.map((c) => (c.id === id ? data : c))
      );
    }
  };

  const getGroup = (id: string) => groups.find((g) => g.id === id);

  const addGroup = async (
    groupData: Omit<Group, 'id' | 'createdAt' | 'memberCount' | 'members'>
  ): Promise<Group | null> => {
    const { ok, data } = await apiRequest<Group>('/api/groups', {
      method: 'POST',
      body: JSON.stringify(groupData),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Group[]>(['groups'], (prev = []) => [data, ...prev]);
      toast.addToast({ type: 'success', title: 'Team Created', message: data.name });
      return data;
    }
    toast.addToast({ type: 'error', title: 'Team Creation Failed' });
    return null;
  };

  const addMemberToGroup = async (groupId: string, member: { name: string; email: string; role: string }) => {
    const { ok, data } = await apiRequest<{ success?: boolean; group?: Group }>(`/api/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify(member),
    });
    if (ok && data?.group) {
      queryClient.setQueryData<Group[]>(['groups'], (prev = []) =>
        prev.map((g) => (g.id === groupId ? data.group! : g))
      );
      toast.addToast({ type: 'success', title: 'Member Added', message: member.name });
    }
  };

  const importMembersToGroup = async (
    groupId: string,
    members: { name: string; email: string; role: string }[]
  ) => {
    const { ok, data } = await apiRequest<{ success?: boolean; count?: number; group?: Group }>(
      `/api/groups/${groupId}/members`,
      {
        method: 'POST',
        body: JSON.stringify({ members }),
      }
    );
    if (ok && data?.group) {
      queryClient.setQueryData<Group[]>(['groups'], (prev = []) =>
        prev.map((g) => (g.id === groupId ? data.group! : g))
      );
      toast.addToast({ type: 'success', title: 'Bulk Import Complete', message: `${members.length} members imported.` });
    }
  };

  const getSession = (joinCodeOrId: string) => {
    const fromLive = live.getSession(joinCodeOrId);
    if (fromLive) return fromLive;
    const clean = joinCodeOrId.trim().toUpperCase();
    return sessions[clean] || Object.values(sessions).find((s) => s.id === joinCodeOrId || s.joinCode === clean);
  };

  const endSession = async (joinCode: string): Promise<Report | null> => {
    const report = await live.endSession(joinCode);
    if (report) {
      queryClient.setQueryData<Report[]>(['reports'], (prev = []) => [report, ...prev.filter((r) => r.id !== report.id)]);
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    }
    return report;
  };

  const createSession = async (
    resourceId: string,
    mode: Session['mode'],
    settings?: Partial<Session['settings']>
  ) => {
    const created = await live.createSession(resourceId, mode, settings);
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
    return created;
  };

  const completeSelfPlaySession = async (joinCode: string): Promise<Report | null> => {
    const report = await live.completeSelfPlaySession(joinCode);
    if (report) {
      queryClient.setQueryData<Report[]>(['reports'], (prev = []) => [
        report,
        ...prev.filter((r) => r.id !== report.id),
      ]);
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    }
    return report;
  };

  const getReport = (id: string) => reports.find((r) => r.id === id);
  const getRoleplayScenario = (id: string) => roleplayScenarios.find((rp) => rp.id === id);

  const resetDemoData = () => {
    queryClient.invalidateQueries();
    toast.addToast({
      type: 'info',
      title: 'Workspace Synced',
      message: 'Refreshed latest persisted data from server.',
    });
  };

  return (
    <QuizbeeContext.Provider
      value={{
        currentUser: auth.currentUser,
        token: auth.token,
        permissions: auth.permissions,
        isAuthenticated: auth.isAuthenticated,
        isLoadingAuth: auth.isLoadingAuth,
        login: auth.login,
        register: auth.register,
        logout: auth.logout,
        switchRole,
        updateCurrentUser: auth.updateCurrentUser,
        allUsers,
        updateUserRole,
        hasRole: auth.hasRole,

        resources,
        getResource,
        addResource,
        updateResource,
        deleteResource,
        duplicateResource,

        courses,
        getCourse,
        addCourse,
        updateCourse,

        groups,
        getGroup,
        addGroup,
        addMemberToGroup,
        importMembersToGroup,

        sessions,
        getSession,
        fetchSessionByCode: live.fetchSessionByCode,
        createSession,
        startSelfPlaySession: live.startSelfPlaySession,
        completeSelfPlaySession,
        joinSession: live.joinSession,
        submitAnswer: live.submitAnswer,
        startSession: live.startSession,
        advanceSessionQuestion: live.advanceSessionQuestion,
        toggleRevealAnswers: live.toggleRevealAnswers,
        toggleLeaderboard: live.toggleLeaderboard,
        endSession,

        reports,
        getReport,

        roleplayScenarios,
        getRoleplayScenario,

        toasts: toast.toasts,
        addToast: toast.addToast,
        removeToast: toast.removeToast,

        resetDemoData,
      }}
    >
      {children}
    </QuizbeeContext.Provider>
  );
};

export const QuizbeeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ToastProvider>
      <AuthProvider>
        <LiveProvider>
          <QuizbeeFacadeProvider>{children}</QuizbeeFacadeProvider>
        </LiveProvider>
      </AuthProvider>
    </ToastProvider>
  );
};

export const useQuizbee = () => {
  const ctx = useContext(QuizbeeContext);
  if (!ctx) throw new Error('useQuizbee must be used within a QuizbeeProvider');
  return ctx;
};
