import React, { createContext, useContext, useState, useEffect } from 'react';
import { Session, Resource, Report, SubmissionResponse } from '../types';
import { apiRequest, getPlayerToken, setPlayerSession } from '../utils/api';
import { getSocket, reconnectSocketWithAuth } from '../utils/socket';
import { useToast } from './ToastContext';

interface LiveContextType {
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
  joinSession: (joinCode: string, participantName: string, avatar?: string) => Promise<{ session: Session; participantId: string; playerToken: string } | null>;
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
}

const LiveContext = createContext<LiveContextType | undefined>(undefined);

export const LiveProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToast } = useToast();
  const [sessions, setSessions] = useState<Record<string, Session>>({});

  useEffect(() => {
    const socket = getSocket();

    const handleStateUpdate = (updatedSession: Session) => {
      if (updatedSession?.joinCode) {
        setSessions((prev) => ({
          ...prev,
          [updatedSession.joinCode]: updatedSession,
        }));
      }
    };

    socket.on('host:state', handleStateUpdate);
    socket.on('player:state', handleStateUpdate);
    socket.on('session-updated', handleStateUpdate);

    return () => {
      socket.off('host:state', handleStateUpdate);
      socket.off('player:state', handleStateUpdate);
      socket.off('session-updated', handleStateUpdate);
    };
  }, []);

  const getSession = (joinCodeOrId: string) => {
    const clean = joinCodeOrId.trim().toUpperCase();
    if (sessions[clean]) return sessions[clean];
    return Object.values(sessions).find((s) => s.id === joinCodeOrId || s.joinCode === clean);
  };

  const fetchSessionByCode = async (code: string) => {
    const clean = code.trim().toUpperCase();
    const { ok, data } = await apiRequest<Session & { resource?: Resource }>(`/api/sessions/${clean}`);
    if (ok && data?.joinCode) {
      setSessions((prev) => ({ ...prev, [data.joinCode]: data }));
      return data;
    }
    return null;
  };

  const createSession = async (
    resourceId: string,
    mode: Session['mode'],
    settings?: Partial<Session['settings']>
  ): Promise<Session> => {
    const { ok, data } = await apiRequest<Session>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ resourceId, mode, settings }),
    });
    if (!ok || !data?.joinCode) {
      throw new Error('Failed to create live session');
    }
    setSessions((prev) => ({ ...prev, [data.joinCode]: data }));
    addToast({
      type: 'success',
      title: 'Session Created!',
      message: `Join Code: ${data.joinCode}`,
    });
    return data;
  };

  const joinSession = async (joinCode: string, participantName: string, avatar = '🚀') => {
    const cleanCode = joinCode.trim().toUpperCase();
    const { ok, data } = await apiRequest<{
      success: boolean;
      playerToken: string;
      participantId: string;
      session: Session;
    }>(`/api/sessions/${cleanCode}/join`, {
      method: 'POST',
      body: JSON.stringify({ name: participantName, avatar }),
    });

    if (!ok || !data?.success) return null;

    setPlayerSession(cleanCode, data.playerToken, data.participantId);
    reconnectSocketWithAuth();
    setSessions((prev) => ({
      ...prev,
      [cleanCode]: {
        ...(data.session as any),
        resource: (prev[cleanCode] as any)?.resource,
      },
    }));

    try {
      getSocket().emit('join-session', {
        sessionCode: cleanCode,
        playerToken: data.playerToken,
        role: 'learner',
      });
    } catch {}

    return {
      session: data.session,
      participantId: data.participantId,
      playerToken: data.playerToken,
    };
  };

  const startSelfPlaySession = async (resourceId: string, avatar = '🐝', assignmentId?: string) => {
    const { ok, data } = await apiRequest<{
      success?: boolean;
      error?: string;
      playerToken: string;
      participantId: string;
      session: Session;
      resource?: Resource;
    }>('/api/sessions/self-play', {
      method: 'POST',
      body: JSON.stringify({ resourceId, avatar, assignmentId }),
    });

    if (!ok || !data?.success || !data.session?.joinCode) {
      throw new Error(data?.error || 'Could not launch this learning activity.');
    }

    const cleanCode = data.session.joinCode.toUpperCase();
    setPlayerSession(cleanCode, data.playerToken, data.participantId);
    reconnectSocketWithAuth();
    const enriched = data.resource ? { ...data.session, resource: data.resource } : data.session;
    setSessions((prev) => ({ ...prev, [cleanCode]: enriched as Session }));

    try {
      getSocket().emit('join-session', {
        sessionCode: cleanCode,
        playerToken: data.playerToken,
        role: 'learner',
      });
    } catch {}

    return {
      session: data.session,
      participantId: data.participantId,
      playerToken: data.playerToken,
      resource: data.resource,
    };
  };

  const completeSelfPlaySession = async (joinCode: string): Promise<Report | null> => {
    const cleanCode = joinCode.trim().toUpperCase();
    const pToken = getPlayerToken();
    if (!pToken) return null;

    const { ok, data } = await apiRequest<{
      success?: boolean;
      session?: Session;
      report?: Report;
    }>(`/api/sessions/${cleanCode}/complete-self`, {
      method: 'POST',
      headers: { 'x-player-token': pToken },
    });

    if (ok && data?.session) {
      setSessions((prev) => ({
        ...prev,
        [cleanCode]: {
          ...data.session!,
          resource: (prev[cleanCode] as any)?.resource,
        },
      }));
      return data.report || null;
    }
    return null;
  };

  // Server-authoritative submission: NEVER grades on the client
  const submitAnswer = async (
    joinCode: string,
    _participantId: string,
    questionId: string,
    selectedOptionIds: string[],
    textAnswer?: string,
    response?: SubmissionResponse
  ) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const pToken = getPlayerToken();
    if (!pToken) return null;

    const payloadBody = {
      questionId,
      selectedOptionIds: response?.selectedOptionIds || selectedOptionIds,
      textAnswer: response?.textAnswer ?? textAnswer,
      orderedIds: response?.orderedIds,
      matchingPairs: response?.matchingPairs,
      categoryAssignments: response?.categoryAssignments,
      response,
    };

    const { ok, data } = await apiRequest<{
      success: boolean;
      isCorrect: boolean;
      pointsEarned: number;
      needsManualGrading?: boolean;
      session: Session;
    }>(`/api/sessions/${cleanCode}/answer`, {
      method: 'POST',
      headers: { 'x-player-token': pToken },
      body: JSON.stringify(payloadBody),
    });

    if (ok && data?.session) {
      setSessions((prev) => ({
        ...prev,
        [cleanCode]: {
          ...data.session,
          resource: (prev[cleanCode] as any)?.resource,
        },
      }));
      try {
        getSocket().emit('join-session', {
          sessionCode: cleanCode,
          playerToken: pToken,
          role: 'learner',
        });
      } catch {}
      return { isCorrect: data.isCorrect, pointsEarned: data.pointsEarned };
    }
    return null;
  };

  const startSession = async (joinCode: string) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const { ok, data } = await apiRequest<{ session: Session }>(`/api/sessions/${cleanCode}/start`, {
      method: 'POST',
    });
    if (ok && data?.session) {
      setSessions((prev) => ({ ...prev, [cleanCode]: data.session }));
    }
    try {
      getSocket().emit('start-session', { sessionCode: cleanCode });
    } catch {}
  };

  const advanceSessionQuestion = async (joinCode: string, totalQuestions?: number) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const current = sessions[cleanCode];
    if (current && current.status !== 'waiting' && totalQuestions !== undefined) {
      if ((current.currentQuestionIndex || 0) + 1 >= totalQuestions) {
        await endSession(cleanCode);
        return;
      }
    }
    const { ok, data } = await apiRequest<{ session: Session }>(`/api/sessions/${cleanCode}/advance`, {
      method: 'POST',
    });
    if (ok && data?.session) {
      setSessions((prev) => ({ ...prev, [cleanCode]: data.session }));
    }
    try {
      getSocket().emit('advance-question', { sessionCode: cleanCode });
    } catch {}
  };

  const toggleRevealAnswers = async (joinCode: string) => {
    const cleanCode = joinCode.trim().toUpperCase();
    const { ok, data } = await apiRequest<{ session: Session }>(`/api/sessions/${cleanCode}/reveal`, {
      method: 'POST',
    });
    if (ok && data?.session) {
      setSessions((prev) => ({ ...prev, [cleanCode]: data.session }));
    }
    try {
      getSocket().emit('reveal-answers', { sessionCode: cleanCode });
    } catch {}
  };

  const toggleLeaderboard = (joinCode: string) => {
    const cleanCode = joinCode.trim().toUpperCase();
    setSessions((prev) => {
      const s = prev[cleanCode];
      if (!s) return prev;
      return { ...prev, [cleanCode]: { ...s, showLeaderboard: !s.showLeaderboard } };
    });
    try {
      getSocket().emit('show-leaderboard', { sessionCode: cleanCode });
    } catch {}
  };

  const endSession = async (joinCode: string): Promise<Report | null> => {
    const cleanCode = joinCode.trim().toUpperCase();
    const { ok, data } = await apiRequest<{ session: Session; report: Report }>(`/api/sessions/${cleanCode}/end`, {
      method: 'POST',
    });
    try {
      getSocket().emit('end-session', { sessionCode: cleanCode });
    } catch {}
    if (ok && data?.session) {
      setSessions((prev) => ({ ...prev, [cleanCode]: data.session }));
      addToast({
        type: 'success',
        title: 'Session Completed!',
        message: `Verified report generated for ${data.session.resourceTitle}`,
      });
      return data.report || null;
    }
    return null;
  };

  return (
    <LiveContext.Provider
      value={{
        sessions,
        getSession,
        fetchSessionByCode,
        createSession,
        startSelfPlaySession,
        completeSelfPlaySession,
        joinSession,
        submitAnswer,
        startSession,
        advanceSessionQuestion,
        toggleRevealAnswers,
        toggleLeaderboard,
        endSession,
      }}
    >
      {children}
    </LiveContext.Provider>
  );
};

export const useLive = () => {
  const ctx = useContext(LiveContext);
  if (!ctx) throw new Error('useLive must be used within a LiveProvider');
  return ctx;
};
