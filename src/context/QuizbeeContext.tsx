import React, { createContext, useContext, useMemo } from 'react';
import {
  User,
  UserRole,
  Resource,
  Course,
  ClassItem,
  AssignmentItem,
  Session,
  Report,
  SubmissionResponse,
  type OrgSubscription,
  type PlanId,
} from '../types';
import type { Permission } from '../../shared/permissions';
import { apiRequest } from '../utils/api';
import { ToastProvider, ToastMessage, useToast } from './ToastContext';
import { AuthProvider, useAuth, type RegisterPayload } from './AuthContext';
import { LiveProvider, useLive } from './LiveContext';
import {
  useResourcesQuery,
  useCoursesQuery,
  useClassesQuery,
  useAssignmentsQuery,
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
  subscription: OrgSubscription | null;
  isPlanExhausted: boolean;
  refreshAuthSession: () => Promise<void>;
  activateFreePlan: (
    organizationName?: string
  ) => Promise<{ success: boolean; error?: string; subscription?: OrgSubscription }>;
  applyAuthSession: (
    token: string,
    user: User,
    serverPermissions?: readonly Permission[],
    nextSubscription?: OrgSubscription | null
  ) => void;
  purchasePlan: (
    planId: PlanId,
    paymentMethod?: string
  ) => Promise<{ success: boolean; error?: string; subscription?: OrgSubscription }>;
  updateSubscriptionState: (sub: OrgSubscription | null) => void;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string; rolePortal?: string }>;
  register: (payload: RegisterPayload) => Promise<{ success: boolean; error?: string; rolePortal?: string; user?: User }>;
  logout: () => Promise<void>;
  updateCurrentUser: (userData: Partial<User>) => void;
  allUsers: User[];
  updateUserRole: (userId: string, newRole: UserRole) => Promise<void>;
  hasRole: (allowed: UserRole[]) => boolean;

  resources: Resource[];
  getResource: (id: string) => Resource | undefined;
  addResource: (
    resource: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'> & { aiDraftReceipt?: string }
  ) => Promise<Resource | null>;
  updateResource: (id: string, updates: Partial<Resource>) => Promise<void>;
  deleteResource: (id: string) => Promise<void>;
  duplicateResource: (id: string) => Promise<Resource | null>;

  courses: Course[];
  getCourse: (id: string) => Course | undefined;
  addCourse: (course: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Course | null>;
  updateCourse: (id: string, updates: Partial<Course>) => Promise<void>;

  classes: ClassItem[];
  addClass: (cls: { name: string; subject: string; gradeLevel: string; color?: string }) => Promise<ClassItem | null>;

  assignments: AssignmentItem[];
  createAssignment: (payload: {
    resourceId: string;
    classId?: string;
    courseId?: string;
    assigneeIds?: string[];
    dueDate: string;
    mandatory?: boolean;
    passingScorePercent?: number;
  }) => Promise<{ assignedCount: number; assignments: AssignmentItem[] } | null>;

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
  ) => Promise<{
    recorded?: boolean;
    needsManualGrading?: boolean;
    answeredCount?: number;
    totalQuestions?: number;
  } | null>;
  startSession: (joinCode: string) => Promise<void>;
  advanceSessionQuestion: (joinCode: string, totalQuestions?: number) => Promise<void>;
  togglePauseSession: (joinCode: string, remainingSeconds?: number) => Promise<void>;
  toggleRevealAnswers: (joinCode: string) => Promise<void>;
  toggleLeaderboard: (joinCode: string) => void;
  endSession: (joinCode: string) => Promise<Report | null>;

  reports: Report[];
  getReport: (id: string) => Report | undefined;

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

  const canListUsers = auth.isAuthenticated && auth.permissions.includes('org.users.read');
  const canReadClasses = auth.isAuthenticated && auth.permissions.includes('class.read');
  const canReadReports = auth.isAuthenticated && auth.permissions.includes('report.read');
  const canReadSessions = auth.isAuthenticated && auth.permissions.includes('session.read');

  const resourcesQuery = useResourcesQuery(auth.isAuthenticated);
  const coursesQuery = useCoursesQuery(auth.isAuthenticated);
  const classesQuery = useClassesQuery(canReadClasses);
  const assignmentsQuery = useAssignmentsQuery(auth.isAuthenticated);
  const reportsQuery = useReportsQuery(canReadReports);
  const usersQuery = useUsersQuery(canListUsers);
  const sessionsQuery = useSessionsQuery(canReadSessions);

  const resources = resourcesQuery.data || [];
  const courses = coursesQuery.data || [];
  const classes = classesQuery.data || [];
  const assignments = assignmentsQuery.data || [];
  const reports = reportsQuery.data || [];
  const allUsers = usersQuery.data || [];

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
    resData: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'> & { aiDraftReceipt?: string }
  ): Promise<Resource | null> => {
    const { ok, status, data } = await apiRequest<
      Resource & { error?: string; subscription?: OrgSubscription }
    >('/api/resources', {
      method: 'POST',
      body: JSON.stringify(resData),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Resource[]>(['resources'], (prev = []) => [data, ...prev]);
      toast.addToast({ type: 'success', title: 'Created!', message: `"${data.title}" saved to library.` });
      void auth.refreshAuthSession();
      return data;
    }
    if (status === 402 || (data as any)?.subscription) {
      if ((data as any)?.subscription) auth.updateSubscriptionState((data as any).subscription);
      else void auth.refreshAuthSession();
    }
    toast.addToast({ type: 'error', title: 'Save Failed', message: (data as any)?.error || 'Could not create resource.' });
    return null;
  };

  const updateResource = async (id: string, updates: Partial<Resource>) => {
    const { ok, data } = await apiRequest<Resource & { error?: string }>(`/api/resources/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Resource[]>(['resources'], (prev = []) =>
        prev.map((r) => (r.id === id ? data : r))
      );
    } else {
      toast.addToast({ type: 'error', title: 'Update Failed', message: (data as any)?.error || 'Could not update resource.' });
    }
  };

  const deleteResource = async (id: string) => {
    const { ok, data } = await apiRequest<{ error?: string }>(`/api/resources/${id}`, { method: 'DELETE' });
    if (ok) {
      queryClient.setQueryData<Resource[]>(['resources'], (prev = []) => prev.filter((r) => r.id !== id));
      toast.addToast({ type: 'info', title: 'Resource Deleted', message: 'Removed from library.' });
    } else {
      toast.addToast({ type: 'error', title: 'Delete Failed', message: data?.error || 'Could not delete resource.' });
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
    const { ok, status, data } = await apiRequest<
      Course & { error?: string; subscription?: OrgSubscription }
    >('/api/courses', {
      method: 'POST',
      body: JSON.stringify(courseData),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<Course[]>(['courses'], (prev = []) => [data, ...prev]);
      toast.addToast({ type: 'success', title: 'Course Created', message: data.title });
      void auth.refreshAuthSession();
      return data;
    }
    if (status === 402 || (data as any)?.subscription) {
      if ((data as any)?.subscription) auth.updateSubscriptionState((data as any).subscription);
      else void auth.refreshAuthSession();
    }
    toast.addToast({ type: 'error', title: 'Course Creation Failed', message: (data as any)?.error });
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

  const addClass = async (cls: { name: string; subject: string; gradeLevel: string; color?: string }) => {
    const { ok, status, data } = await apiRequest<
      ClassItem & { error?: string; subscription?: OrgSubscription }
    >('/api/classes', {
      method: 'POST',
      body: JSON.stringify(cls),
    });
    if (ok && data?.id) {
      queryClient.setQueryData<ClassItem[]>(['classes'], (prev = []) => [data, ...prev]);
      toast.addToast({ type: 'success', title: 'Class Created', message: `${data.name} (${data.joinCode})` });
      void auth.refreshAuthSession();
      return data;
    }
    if (status === 402 || (data as any)?.subscription) {
      if ((data as any)?.subscription) auth.updateSubscriptionState((data as any).subscription);
      else void auth.refreshAuthSession();
    }
    toast.addToast({ type: 'error', title: 'Class Creation Failed', message: (data as any)?.error });
    return null;
  };

  const createAssignment: QuizbeeContextType['createAssignment'] = async (payload) => {
    const { ok, status, data } = await apiRequest<{
      success?: boolean;
      assignedCount?: number;
      assignments?: AssignmentItem[];
      error?: string;
      subscription?: OrgSubscription;
    }>('/api/assignments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (ok && data?.success) {
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
      toast.addToast({
        type: 'success',
        title: 'Assignment Created',
        message: `Assigned to ${data.assignedCount || 0} learner(s).`,
      });
      void auth.refreshAuthSession();
      return {
        assignedCount: data.assignedCount || 0,
        assignments: data.assignments || [],
      };
    }
    if (status === 402 || data?.subscription) {
      if (data?.subscription) auth.updateSubscriptionState(data.subscription);
      else void auth.refreshAuthSession();
    }
    toast.addToast({ type: 'error', title: 'Assignment Failed', message: data?.error || 'Could not assign work.' });
    return null;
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
    void auth.refreshAuthSession();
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
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
    }
    return report;
  };

  const getReport = (id: string) => reports.find((r) => r.id === id);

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
        subscription: auth.subscription,
        isPlanExhausted: auth.isPlanExhausted,
        refreshAuthSession: auth.refreshAuthSession,
        activateFreePlan: auth.activateFreePlan,
        applyAuthSession: auth.applyAuthSession,
        purchasePlan: auth.purchasePlan,
        updateSubscriptionState: auth.updateSubscriptionState,
        isAuthenticated: auth.isAuthenticated,
        isLoadingAuth: auth.isLoadingAuth,
        login: auth.login,
        register: auth.register,
        logout: auth.logout,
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

        classes,
        addClass,

        assignments,
        createAssignment,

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
        togglePauseSession: live.togglePauseSession,
        toggleRevealAnswers: live.toggleRevealAnswers,
        toggleLeaderboard: live.toggleLeaderboard,
        endSession,

        reports,
        getReport,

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
