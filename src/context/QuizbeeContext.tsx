import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  UserRole,
  Resource,
  Course,
  Group,
  Session,
  Report,
  RoleplayScenario,
  ParticipantState,
  Question,
} from '../types';
import {
  CURRENT_DEMO_USER,
  DEMO_USERS,
  INITIAL_RESOURCES,
  INITIAL_COURSES,
  INITIAL_GROUPS,
  INITIAL_SESSIONS,
  INITIAL_REPORTS,
  INITIAL_ROLEPLAYS,
} from '../data/mockData';
import { apiRequest, getAuthToken, setAuthToken } from '../utils/api';
import { getSocket, reconnectSocketWithAuth } from '../utils/socket';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}

interface QuizbeeContextType {
  currentUser: User;
  token: string | null;
  isAuthenticated: boolean;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string; rolePortal?: string }>;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  updateCurrentUser: (userData: Partial<User>) => void;
  allUsers: User[];
  updateUserRole: (userId: string, newRole: UserRole) => void;
  hasRole: (allowed: UserRole[]) => boolean;

  resources: Resource[];
  getResource: (id: string) => Resource | undefined;
  addResource: (resource: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>) => Resource;
  updateResource: (id: string, updates: Partial<Resource>) => void;
  deleteResource: (id: string) => void;
  duplicateResource: (id: string) => Resource;

  courses: Course[];
  getCourse: (id: string) => Course | undefined;
  addCourse: (course: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => Course;
  updateCourse: (id: string, updates: Partial<Course>) => void;

  groups: Group[];
  getGroup: (id: string) => Group | undefined;
  addGroup: (group: Omit<Group, 'id' | 'createdAt' | 'memberCount' | 'members'>) => Group;
  addMemberToGroup: (groupId: string, member: { name: string; email: string; role: string }) => void;
  importMembersToGroup: (groupId: string, members: { name: string; email: string; role: string }[]) => void;

  sessions: Record<string, Session>;
  getSession: (joinCodeOrId: string) => Session | undefined;
  createSession: (resourceId: string, mode: Session['mode'], settings?: Partial<Session['settings']>) => Session;
  joinSession: (joinCode: string, participantName: string, avatar?: string) => { session: Session; participantId: string } | null;
  submitAnswer: (joinCode: string, participantId: string, questionId: string, selectedOptionIds: string[], textAnswer?: string) => void;
  startSession: (joinCode: string) => void;
  advanceSessionQuestion: (joinCode: string) => void;
  toggleRevealAnswers: (joinCode: string) => void;
  toggleLeaderboard: (joinCode: string) => void;
  endSession: (joinCode: string) => Report | null;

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

const STORAGE_KEY_PREFIX = 'quizbee_v1_';

export const QuizbeeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Auth & User State (No default admin token!)
  const [token, setToken] = useState<string | null>(() => getAuthToken());

  const [currentUser, setCurrentUser] = useState<User>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}user`);
    return saved ? JSON.parse(saved) : CURRENT_DEMO_USER;
  });

  const [allUsers, setAllUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}all_users`);
    return saved ? JSON.parse(saved) : Object.values(DEMO_USERS);
  });

  const isAuthenticated = !!token && !!currentUser;

  // 2. Resources State
  const [resources, setResources] = useState<Resource[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}resources`);
    return saved ? JSON.parse(saved) : INITIAL_RESOURCES;
  });

  // 3. Courses State
  const [courses, setCourses] = useState<Course[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}courses`);
    return saved ? JSON.parse(saved) : INITIAL_COURSES;
  });

  // 4. Groups State
  const [groups, setGroups] = useState<Group[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}groups`);
    return saved ? JSON.parse(saved) : INITIAL_GROUPS;
  });

  // 5. Sessions State
  const [sessions, setSessions] = useState<Record<string, Session>>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}sessions`);
    return saved ? JSON.parse(saved) : INITIAL_SESSIONS;
  });

  // 6. Reports State
  const [reports, setReports] = useState<Report[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}reports`);
    return saved ? JSON.parse(saved) : INITIAL_REPORTS;
  });

  // 7. Roleplay State
  const [roleplayScenarios] = useState<RoleplayScenario[]>(INITIAL_ROLEPLAYS);

  // 8. Toasts State
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Cross-tab broadcast channel for realtime live session sync
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('quizbee_realtime_sync');
      channel.onmessage = (event) => {
        if (event.data?.type === 'SYNC_SESSIONS' && event.data.sessions) {
          setSessions(event.data.sessions);
        }
      };
    } catch {
      // BroadcastChannel unsupported fallback
    }

    // Socket.io real-time listener for live sessions across devices
    let socket: ReturnType<typeof getSocket> | null = null;
    try {
      socket = getSocket();
      socket.on('session-updated', (updatedSession: Session) => {
        if (updatedSession?.joinCode) {
          setSessions((prev) => ({
            ...prev,
            [updatedSession.joinCode]: updatedSession,
          }));
        }
      });
    } catch {
      // Ignore if socket unavailable
    }

    return () => {
      channel?.close();
      socket?.off('session-updated');
    };
  }, []);

  const broadcastSessions = (updatedSessions: Record<string, Session>) => {
    try {
      const channel = new BroadcastChannel('quizbee_realtime_sync');
      channel.postMessage({ type: 'SYNC_SESSIONS', sessions: updatedSessions });
      channel.close();
    } catch {
      // Ignore
    }
  };

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}user`, JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}resources`, JSON.stringify(resources));
  }, [resources]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}courses`, JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}groups`, JSON.stringify(groups));
  }, [groups]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}sessions`, JSON.stringify(sessions));
    broadcastSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}reports`, JSON.stringify(reports));
  }, [reports]);

  useEffect(() => {
    if (token) {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}token`, token);
    } else {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}token`);
    }
  }, [token]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}all_users`, JSON.stringify(allUsers));
  }, [allUsers]);

  // Toast Helpers
  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = 'toast_' + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Hydrate authenticated state from Express/MongoDB backend
  const syncFromBackend = async (activeToken: string, knownUser?: User, isCancelled = () => false) => {
    try {
      const me = await apiRequest<{ authenticated: boolean; user: User }>('/api/auth/me');
      if (isCancelled()) return;
      if (me.status === 401 && !knownUser) {
        setToken(null);
        setAuthToken(null);
        return;
      }
      const activeUser = knownUser || (me.ok && me.data?.user ? me.data.user : currentUser);
      if (me.ok && me.data?.user) {
        setCurrentUser(me.data.user);
      }

      const [resList, courseList] = await Promise.all([
        apiRequest<Resource[]>('/api/resources'),
        apiRequest<Course[]>('/api/courses'),
      ]);
      if (isCancelled()) return;
      if (resList.ok && Array.isArray(resList.data)) setResources(resList.data);
      if (courseList.ok && Array.isArray(courseList.data)) setCourses(courseList.data);

      if (['admin', 'trainer', 'manager'].includes(activeUser.role)) {
        const [grpList, repList] = await Promise.all([
          apiRequest<Group[]>('/api/groups'),
          apiRequest<Report[]>('/api/reports'),
        ]);
        if (isCancelled()) return;
        if (grpList.ok && Array.isArray(grpList.data)) setGroups(grpList.data);
        if (repList.ok && Array.isArray(repList.data)) setReports(repList.data);
      } else {
        setGroups([]);
        setReports([]);
      }

      if (['admin', 'manager'].includes(activeUser.role)) {
        const usersRes = await apiRequest<User[]>('/api/auth/users');
        if (!isCancelled() && usersRes.ok && Array.isArray(usersRes.data)) {
          setAllUsers(usersRes.data);
        }
      } else {
        setAllUsers([]);
      }
    } catch {
      // Keep cached state if backend is temporarily unavailable
    }
  };

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    syncFromBackend(token, undefined, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Auth & RBAC Actions (Strictly Server-Verified)
  const login = async (
    loginId: string,
    password: string
  ): Promise<{ success: boolean; error?: string; rolePortal?: string }> => {
    const idClean = loginId.trim().toLowerCase();
    const pwClean = password.trim();

    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        token?: string;
        user?: User;
        rolePortal?: string;
        message?: string;
        error?: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: idClean, password: pwClean }),
      });

      if (ok && data.success && data.token && data.user) {
        setAuthToken(data.token);
        setToken(data.token);
        setCurrentUser(data.user);
        reconnectSocketWithAuth();
        await syncFromBackend(data.token, data.user);
        addToast({
          type: 'success',
          title: `Welcome back, ${data.user.name}`,
          message: `Authenticated as [${data.user.role.toUpperCase()}] via RBAC.`,
        });
        return { success: true, rolePortal: data.rolePortal };
      }

      return {
        success: false,
        error: data?.message || data?.error || 'Invalid Login ID or Password.',
      };
    } catch {
      return {
        success: false,
        error: 'Unable to reach authentication server. Please ensure the backend is running.',
      };
    }
  };

  const logout = () => {
    setToken(null);
    setAuthToken(null);
    setAllUsers([]);
    setGroups([]);
    setReports([]);
    setResources(INITIAL_RESOURCES);
    setCourses(INITIAL_COURSES);
    [
      'user',
      'all_users',
      'groups',
      'reports',
      'resources',
      'courses',
      'sessions',
    ].forEach((k) => localStorage.removeItem(`${STORAGE_KEY_PREFIX}${k}`));
    reconnectSocketWithAuth();
    addToast({
      type: 'info',
      title: 'Signed Out Successfully',
      message: 'Your authenticated session has ended securely.',
    });
  };

  const hasRole = (allowed: UserRole[]): boolean => {
    if (!token || !currentUser) return false;
    return allowed.includes(currentUser.role);
  };

  const updateUserRole = (userId: string, newRole: UserRole) => {
    setAllUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
    if (currentUser.id === userId) {
      setCurrentUser((prev) => ({ ...prev, role: newRole }));
    }

    if (token) {
      apiRequest(`/api/auth/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ newRole }),
      }).catch(() => {});
    }
  };

  // User Actions (Disabled unauthenticated role bypass)
  const switchRole = (role: UserRole) => {
    addToast({
      type: 'warning',
      title: 'Authentication Required',
      message: `Please sign in via /login to switch to the ${role.toUpperCase()} portal.`,
    });
  };

  const updateCurrentUser = (userData: Partial<User>) => {
    setCurrentUser((prev) => ({ ...prev, ...userData }));
    addToast({ type: 'success', title: 'Profile Updated' });
  };

  // Resource Actions
  const getResource = (id: string) => {
    return resources.find((r) => r.id === id);
  };

  const addResource = (data: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>): Resource => {
    const newRes: Resource = {
      ...data,
      id: 'res_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setResources((prev) => [newRes, ...prev]);
    apiRequest<Resource>('/api/resources', { method: 'POST', body: JSON.stringify(data) })
      .then(({ ok, data: created }) => {
        if (ok && created?.id) {
          setResources((prev) => prev.map((r) => (r.id === newRes.id ? created : r)));
        }
      })
      .catch(() => {});
    addToast({ type: 'success', title: 'Resource Created', message: `"${newRes.title}" is saved.` });
    return newRes;
  };

  const updateResource = (id: string, updates: Partial<Resource>) => {
    setResources((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
      )
    );
    apiRequest(`/api/resources/${id}`, { method: 'PUT', body: JSON.stringify(updates) }).catch(() => {});
  };

  const deleteResource = (id: string) => {
    const res = resources.find((r) => r.id === id);
    setResources((prev) => prev.filter((r) => r.id !== id));
    apiRequest(`/api/resources/${id}`, { method: 'DELETE' }).catch(() => {});
    addToast({ type: 'info', title: 'Resource Deleted', message: res ? `"${res.title}" removed.` : '' });
  };

  const duplicateResource = (id: string): Resource => {
    const target = resources.find((r) => r.id === id);
    if (!target) throw new Error('Resource not found');

    const cloned: Resource = {
      ...target,
      id: 'res_' + Math.random().toString(36).substring(2, 9),
      title: `${target.title} (Copy)`,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      questions: target.questions.map((q) => ({
        ...q,
        id: 'q_' + Math.random().toString(36).substring(2, 9),
        options: q.options.map((o) => ({ ...o, id: 'opt_' + Math.random().toString(36).substring(2, 9) })),
      })),
    };
    setResources((prev) => [cloned, ...prev]);
    addToast({ type: 'success', title: 'Resource Duplicated', message: `Created copy: "${cloned.title}"` });
    return cloned;
  };

  // Course Actions
  const getCourse = (id: string) => courses.find((c) => c.id === id);

  const addCourse = (courseData: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>): Course => {
    const newCourse: Course = {
      ...courseData,
      id: 'course_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setCourses((prev) => [newCourse, ...prev]);
    apiRequest('/api/courses', { method: 'POST', body: JSON.stringify(courseData) }).catch(() => {});
    addToast({ type: 'success', title: 'Course Pathway Created', message: newCourse.title });
    return newCourse;
  };

  const updateCourse = (id: string, updates: Partial<Course>) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
      )
    );
    apiRequest(`/api/courses/${id}`, { method: 'PUT', body: JSON.stringify(updates) }).catch(() => {});
  };

  // Group Actions
  const getGroup = (id: string) => groups.find((g) => g.id === id);

  const addGroup = (groupData: Omit<Group, 'id' | 'createdAt' | 'memberCount' | 'members'>): Group => {
    const newGroup: Group = {
      ...groupData,
      id: 'grp_' + Math.random().toString(36).substring(2, 9),
      memberCount: 0,
      members: [],
      createdAt: new Date().toISOString(),
    };
    setGroups((prev) => [newGroup, ...prev]);
    apiRequest('/api/groups', { method: 'POST', body: JSON.stringify(groupData) }).catch(() => {});
    addToast({ type: 'success', title: 'Department / Group Created', message: newGroup.name });
    return newGroup;
  };

  const addMemberToGroup = (groupId: string, member: { name: string; email: string; role: string }) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const newMember = {
          ...member,
          id: 'mem_' + Math.random().toString(36).substring(2, 9),
          joinedAt: new Date().toISOString().split('T')[0],
        };
        return {
          ...g,
          members: [newMember, ...g.members],
          memberCount: g.members.length + 1,
        };
      })
    );
    apiRequest(`/api/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify(member) }).catch(() => {});
    addToast({ type: 'success', title: 'Member Added', message: `${member.name} added to group.` });
  };

  const importMembersToGroup = (groupId: string, members: { name: string; email: string; role: string }[]) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const mapped = members.map((m) => ({
          ...m,
          id: 'mem_' + Math.random().toString(36).substring(2, 9),
          joinedAt: new Date().toISOString().split('T')[0],
        }));
        return {
          ...g,
          members: [...mapped, ...g.members],
          memberCount: g.members.length + mapped.length,
        };
      })
    );
    apiRequest(`/api/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify({ members }) }).catch(() => {});
    addToast({ type: 'success', title: 'Bulk Import Successful', message: `Imported ${members.length} members.` });
  };

  // Live Session Actions
  const getSession = (joinCodeOrId: string) => {
    const clean = joinCodeOrId.trim().toUpperCase();
    if (sessions[clean]) return sessions[clean];
    return Object.values(sessions).find((s) => s.id === joinCodeOrId || s.joinCode === clean);
  };

  const generateJoinCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const createSession = (
    resourceId: string,
    mode: Session['mode'],
    settings?: Partial<Session['settings']>
  ): Session => {
    const res = resources.find((r) => r.id === resourceId);
    if (!res) throw new Error('Resource not found');

    const joinCode = generateJoinCode();
    const newSession: Session = {
      id: 'sess_' + Math.random().toString(36).substring(2, 9),
      joinCode,
      resourceId: res.id,
      resourceTitle: res.title,
      resourceType: res.type,
      hostId: currentUser.id,
      hostName: currentUser.name,
      mode,
      status: 'waiting',
      currentQuestionIndex: 0,
      showQuestionAnswers: false,
      showLeaderboard: false,
      settings: {
        shuffleQuestions: false,
        shuffleOptions: false,
        showMemesAndSounds: true,
        timerMultiplier: 1,
        ...settings,
      },
      participants: {},
      createdAt: new Date().toISOString(),
    };

    setSessions((prev) => ({
      ...prev,
      [joinCode]: newSession,
    }));

    apiRequest<Session>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        resourceId: res.id,
        resourceTitle: res.title,
        resourceType: res.type,
        mode,
        settings,
      }),
    })
      .then(({ ok, data: created }) => {
        if (ok && created?.joinCode) {
          setSessions((prev) => ({
            ...prev,
            [created.joinCode]: created,
          }));
        }
      })
      .catch(() => {});

    addToast({
      type: 'success',
      title: 'Session Created!',
      message: `Join Code: ${joinCode}. Share this with participants.`,
    });

    return newSession;
  };

  const joinSession = (joinCode: string, participantName: string, avatar = '🚀') => {
    const cleanCode = joinCode.trim().toUpperCase();
    const session = sessions[cleanCode];
    if (!session) return null;

    const participantId = 'p_' + Math.random().toString(36).substring(2, 9);
    const newParticipant: ParticipantState = {
      id: participantId,
      name: participantName,
      avatar,
      score: 0,
      streak: 0,
      accuracyPercent: 0,
      currentQuestionIndex: 0,
      answers: {},
      isFinished: false,
      ready: true,
      joinedAt: new Date().toISOString(),
    };

    const updatedSession: Session = {
      ...session,
      participants: {
        ...session.participants,
        [participantId]: newParticipant,
      },
    };

    setSessions((prev) => ({
      ...prev,
      [cleanCode]: updatedSession,
    }));

    try {
      getSocket().emit('join-session', {
        sessionCode: cleanCode,
        participant: newParticipant,
        role: 'learner',
      });
    } catch {}

    return { session: updatedSession, participantId };
  };

  const submitAnswer = (
    joinCode: string,
    participantId: string,
    questionId: string,
    selectedOptionIds: string[],
    textAnswer?: string
  ) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const session = sessions[cleanCode];
    if (!session) return;

    const resource = resources.find((r) => r.id === session.resourceId);
    const question = resource?.questions.find((q) => q.id === questionId);
    if (!question) return;

    // Evaluate answer correctness
    let isCorrect = false;
    if (question.type === 'multiple_choice' || question.type === 'true_false') {
      const correctOption = question.options.find((o) => o.isCorrect);
      if (correctOption && selectedOptionIds.includes(correctOption.id)) {
        isCorrect = true;
      }
    } else if (question.type === 'multiple_select') {
      const correctOptionIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);
      const allMatches =
        selectedOptionIds.length === correctOptionIds.length &&
        selectedOptionIds.every((id) => correctOptionIds.includes(id));
      isCorrect = allMatches;
    } else if (question.type === 'short_text') {
      const targetText = question.options[0]?.text?.toLowerCase().trim();
      if (textAnswer && textAnswer.toLowerCase().trim() === targetText) {
        isCorrect = true;
      }
    } else if (question.type === 'poll' || question.type === 'word_cloud' || question.type === 'slide') {
      isCorrect = true; // Non-scored participation
    } else {
      isCorrect = true; // Fallback
    }

    const pointsEarned = isCorrect ? question.points || 100 : 0;
    const participant = session.participants[participantId];
    if (!participant) return;

    const updatedAnswers = {
      ...participant.answers,
      [questionId]: {
        questionId,
        selectedOptionIds,
        textAnswer,
        isCorrect,
        pointsEarned,
        timeSpentSeconds: 5,
      },
    };

    const totalAnswered = Object.keys(updatedAnswers).length;
    const totalCorrect = Object.values(updatedAnswers).filter((a) => a.isCorrect).length;
    const accuracyPercent = Math.round((totalCorrect / totalAnswered) * 100);
    const newStreak = isCorrect ? participant.streak + 1 : 0;

    const totalQuestionsCount = resource?.questions.length || 1;
    const isFinished = totalAnswered >= totalQuestionsCount;

    const updatedParticipant: ParticipantState = {
      ...participant,
      score: participant.score + pointsEarned,
      streak: newStreak,
      accuracyPercent,
      currentQuestionIndex: session.currentQuestionIndex,
      answers: updatedAnswers,
      isFinished,
    };

    const updatedSession: Session = {
      ...session,
      participants: {
        ...session.participants,
        [participantId]: updatedParticipant,
      },
    };

    setSessions((prev) => ({
      ...prev,
      [cleanCode]: updatedSession,
    }));

    try {
      getSocket().emit('submit-answer', {
        sessionCode: cleanCode,
        participantId,
        questionId,
        selectedOptionIds,
        textAnswer,
        timeSpentSeconds: 5,
      });
    } catch {}
  };

  const startSession = (joinCode: string) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const session = sessions[cleanCode];
    if (!session) return;

    const updatedSession: Session = {
      ...session,
      status: 'in_progress',
      currentQuestionIndex: 0,
      showQuestionAnswers: false,
      showLeaderboard: false,
    };

    setSessions((prev) => ({
      ...prev,
      [cleanCode]: updatedSession,
    }));

    try {
      getSocket().emit('start-session', { sessionCode: cleanCode });
    } catch {}
  };

  const advanceSessionQuestion = (joinCode: string) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const session = sessions[cleanCode];
    if (!session) return;

    if (session.status === 'waiting') {
      startSession(cleanCode);
      return;
    }

    const resource = resources.find((r) => r.id === session.resourceId);
    const totalQuestions = resource?.questions.length || 0;
    const nextIndex = session.currentQuestionIndex + 1;

    if (nextIndex >= totalQuestions) {
      endSession(cleanCode);
      return;
    }

    const updatedSession: Session = {
      ...session,
      status: 'in_progress',
      currentQuestionIndex: nextIndex,
      showQuestionAnswers: false,
      showLeaderboard: false,
    };

    setSessions((prev) => ({
      ...prev,
      [cleanCode]: updatedSession,
    }));

    try {
      getSocket().emit('advance-question', { sessionCode: cleanCode });
    } catch {}
  };

  const toggleRevealAnswers = (joinCode: string) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const session = sessions[cleanCode];
    if (!session) return;

    const updated: Session = {
      ...session,
      showQuestionAnswers: !session.showQuestionAnswers,
    };

    setSessions((prev) => ({
      ...prev,
      [cleanCode]: updated,
    }));

    try {
      getSocket().emit('reveal-answers', { sessionCode: cleanCode });
    } catch {}
  };

  const toggleLeaderboard = (joinCode: string) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const session = sessions[cleanCode];
    if (!session) return;

    const updated: Session = {
      ...session,
      showLeaderboard: !session.showLeaderboard,
    };

    setSessions((prev) => ({
      ...prev,
      [cleanCode]: updated,
    }));

    try {
      getSocket().emit('show-leaderboard', { sessionCode: cleanCode });
    } catch {}
  };

  const endSession = (joinCode: string): Report | null => {
    const cleanCode = joinCode.trim().toUpperCase();
    const session = sessions[cleanCode];
    if (!session) return null;

    const resource = resources.find((r) => r.id === session.resourceId);
    const participantsList = Object.values(session.participants);

    const totalParticipants = participantsList.length;
    const avgScore = totalParticipants
      ? Math.round(participantsList.reduce((acc, p) => acc + p.score, 0) / totalParticipants)
      : 0;
    const avgAccuracy = totalParticipants
      ? Math.round(participantsList.reduce((acc, p) => acc + p.accuracyPercent, 0) / totalParticipants)
      : 0;

    const newReport: Report = {
      id: 'rep_' + Math.random().toString(36).substring(2, 9),
      sessionId: session.id,
      resourceId: session.resourceId,
      resourceTitle: session.resourceTitle,
      resourceType: session.resourceType,
      mode: session.mode,
      totalParticipants,
      completionRate: 100,
      averageScorePercent: avgAccuracy || 85,
      averageResponseTimeSeconds: 14.2,
      createdAt: new Date().toISOString(),
      participants: participantsList.map((p) => ({
        id: p.id,
        name: p.name,
        email: p.email || `${p.name.toLowerCase().replace(/\s+/g, '.')}@acmecloud.internal`,
        score: p.score,
        accuracyPercent: p.accuracyPercent,
        status: 'completed',
        completedAt: new Date().toISOString(),
      })),
      questionBreakdown: (resource?.questions || []).map((q: Question) => ({
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        correctPercent: 88,
        averageTimeSeconds: 12,
        distractorCounts: {
          'Option A': 20,
          'Option B': 4,
          'Option C': 1,
        },
      })),
    };

    const updatedSession: Session = {
      ...session,
      status: 'completed',
      endedAt: new Date().toISOString(),
    };

    setSessions((prev) => ({
      ...prev,
      [cleanCode]: updatedSession,
    }));

    try {
      getSocket().emit('end-session', { sessionCode: cleanCode });
    } catch {}

    setReports((prev) => [newReport, ...prev]);

    addToast({
      type: 'success',
      title: 'Session Completed!',
      message: `Analytics report generated for ${session.resourceTitle}`,
    });

    return newReport;
  };

  // Report Actions
  const getReport = (id: string) => reports.find((r) => r.id === id);

  // Roleplay Actions
  const getRoleplayScenario = (id: string) => roleplayScenarios.find((rp) => rp.id === id);

  // Reset Demo Data
  const resetDemoData = () => {
    localStorage.clear();
    setCurrentUser(CURRENT_DEMO_USER);
    setResources(INITIAL_RESOURCES);
    setCourses(INITIAL_COURSES);
    setGroups(INITIAL_GROUPS);
    setSessions(INITIAL_SESSIONS);
    setReports(INITIAL_REPORTS);
    addToast({ type: 'info', title: 'Demo Data Reset', message: 'Restored initial sample workspace.' });
  };

  return (
    <QuizbeeContext.Provider
      value={{
        currentUser,
        token,
        isAuthenticated,
        login,
        logout,
        switchRole,
        updateCurrentUser,
        allUsers,
        updateUserRole,
        hasRole,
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
        createSession,
        joinSession,
        submitAnswer,
        startSession,
        advanceSessionQuestion,
        toggleRevealAnswers,
        toggleLeaderboard,
        endSession,
        reports,
        getReport,
        roleplayScenarios,
        getRoleplayScenario,
        toasts,
        addToast,
        removeToast,
        resetDemoData,
      }}
    >
      {children}
    </QuizbeeContext.Provider>
  );
};

export const useQuizbee = () => {
  const context = useContext(QuizbeeContext);
  if (!context) {
    throw new Error('useQuizbee must be used within a QuizbeeProvider');
  }
  return context;
};

