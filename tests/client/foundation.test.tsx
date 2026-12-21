import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQuizbeeQueryClient } from '../../src/lib/queryClient';
import { QuizbeeProvider, useQuizbee } from '../../src/context/QuizbeeContext';
import { RequireAuth } from '../../src/components/auth/ProtectedRoute';
import { InviteAcceptPage } from '../../src/pages/auth/InviteAcceptPage';
import { AuthProvider, useAuth } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { apiRequest, setAuthToken, refreshAccessToken } from '../../src/utils/api';
import { PlayRoomPage } from '../../src/pages/live/PlayRoomPage';
import { ResultsPage } from '../../src/pages/live/ResultsPage';
import { HostRoomPage } from '../../src/pages/live/HostRoomPage';
import { LobbyPage } from '../../src/pages/learner/LobbyPage';
import { AiStudioPage } from '../../src/pages/app/AiStudioPage';
import { EditorPage } from '../../src/pages/editor/EditorPage';
import { ReportsPage } from '../../src/pages/app/ReportsPage';
import { HomePage } from '../../src/pages/public/HomePage';
import { BillingPlanPage } from '../../src/pages/app/BillingPlanPage';
import { SignupPage } from '../../src/pages/auth/SignupPage';
import { LearnerFlashcardsPage } from '../../src/pages/learner/LearnerFlashcardsPage';
import { TeacherAssignmentsPage } from '../../src/pages/app/TeacherAssignmentsPage';

const AuthInspector: React.FC = () => {
  const { currentUser, isAuthenticated } = useQuizbee();
  return (
    <div>
      <span data-testid="auth-flag">{String(isAuthenticated)}</span>
      <span data-testid="auth-user">{currentUser ? currentUser.email : 'NULL'}</span>
    </div>
  );
};

const SignupTrigger: React.FC = () => {
  const { register, currentUser, isAuthenticated } = useAuth();
  return (
    <div>
      <button
        onClick={() =>
          void register({
            name: 'New Signup',
            email: 'newsignup@quizbee.com',
            password: 'Password@123',
          })
        }
      >
        Trigger Signup
      </button>
      <span data-testid="signup-state">{isAuthenticated ? currentUser?.email : 'LOGGED_OUT'}</span>
    </div>
  );
};

describe('Phase 1: Client Auth Isolation, Signup Update & Invite Route', () => {
  it('never falls back to an admin demo user when logged out and redirects protected routes to /login', async () => {
    const qc = createQuizbeeQueryClient();
    render(
      <QueryClientProvider client={qc}>
        <QuizbeeProvider>
          <MemoryRouter initialEntries={['/teacher']}>
            <Routes>
              <Route path="/login" element={<div data-testid="login-page">Login Screen</div>} />
              <Route element={<RequireAuth />}>
                <Route path="/teacher" element={<div>Secret Teacher Dashboard</div>} />
              </Route>
            </Routes>
            <AuthInspector />
          </MemoryRouter>
        </QuizbeeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeTruthy();
    });
    expect(screen.getByTestId('auth-flag').textContent).toBe('false');
    expect(screen.getByTestId('auth-user').textContent).toBe('NULL');
  });

  it('renders InviteAcceptPage on /invite/:token instead of JoinPage', () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/invite/tok_supersecret99?email=invited@acme.com&org=Acme']}>
            <Routes>
              <Route path="/invite/:token" element={<InviteAcceptPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    expect(screen.getByText(/Accept Workspace Invite/i)).toBeTruthy();
    expect(screen.getByText(/tok_su…et99/i)).toBeTruthy();
  });

  it('updates AuthContext state immediately after register()', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          success: true,
          token: 'jwt_signup_token',
          rolePortal: '/learn',
          user: {
            id: 'usr_new_1',
            name: 'New Signup',
            email: 'newsignup@quizbee.com',
            avatar: '',
            role: 'learner',
            organizationId: 'org_acme',
            organizationName: 'Acme Technologies Inc.',
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    ) as any;

    try {
      render(
        <ToastProvider>
          <AuthProvider>
            <SignupTrigger />
          </AuthProvider>
        </ToastProvider>
      );

      expect(screen.getByTestId('signup-state').textContent).toBe('LOGGED_OUT');
      screen.getByText('Trigger Signup').click();

      await waitFor(() => {
        expect(screen.getByTestId('signup-state').textContent).toBe('newsignup@quizbee.com');
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('clears React auth state immediately when refresh fails and skips duplicate refresh if token already rotated', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'stale_access_token');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({ id: 'usr_1', name: 'Alex', email: 'learner@quizbee.com', role: 'learner', organizationId: 'org_acme', organizationName: 'Acme' })
    );
    localStorage.setItem('quizbee_v1_accessibility', '{"highContrast":true}');

    // 1. Both /me and /refresh return 401 -> React auth state must clear!
    global.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/learn']}>
              <AuthInspector />
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await apiRequest('/api/resources');

      await waitFor(() => {
        expect(screen.getByTestId('auth-flag').textContent).toBe('false');
        expect(screen.getByTestId('auth-user').textContent).toBe('NULL');
      });

      // Accessibility preference must survive expired/logout cleanup
      expect(localStorage.getItem('quizbee_v1_accessibility')).toBe('{"highContrast":true}');

      // 2. Peer-tab already rotated token check: must NOT call fetch('/api/auth/refresh') again
      const fetchSpy = vi.fn();
      global.fetch = fetchSpy as any;
      setAuthToken('newer_rotated_token_from_peer_tab');
      const resToken = await refreshAccessToken('older_failed_token');
      expect(resToken).toBe('newer_rotated_token_from_peer_tab');
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('launches learner self-play on /learn/activities/:activityId and never falls back to QUIZ88', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'learner_jwt');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_learner_1',
        name: 'Alex Rivera',
        email: 'learner@quizbee.com',
        avatar: '',
        role: 'learner',
        organizationId: 'org_acme',
        organizationName: 'Acme',
      })
    );

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: {
              id: 'usr_learner_1',
              name: 'Alex Rivera',
              email: 'learner@quizbee.com',
              avatar: '',
              role: 'learner',
              organizationId: 'org_acme',
              organizationName: 'Acme',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/self-play')) {
        return new Response(
          JSON.stringify({
            success: true,
            playerToken: 'ptok_self_1',
            participantId: 'p_self_1',
            session: {
              id: 'sess_sp_1',
              joinCode: 'SELF99',
              resourceId: 'res_pub_1',
              resourceTitle: 'Self-Play Quiz',
              resourceType: 'quiz',
              hostId: 'usr_learner_1',
              hostName: 'Alex Rivera',
              mode: 'live_participant',
              status: 'in_progress',
              currentQuestionIndex: 0,
              showQuestionAnswers: false,
              showLeaderboard: false,
              settings: { shuffleQuestions: false, shuffleOptions: true, showMemesAndSounds: true, timerMultiplier: 1 },
              createdAt: new Date().toISOString(),
              participants: {
                p_self_1: {
                  id: 'p_self_1',
                  userId: 'usr_learner_1',
                  name: 'Alex Rivera',
                  avatar: '🐝',
                  score: 0,
                  streak: 0,
                  accuracyPercent: 0,
                  currentQuestionIndex: 0,
                  answers: {},
                  isFinished: false,
                  ready: true,
                },
              },
            },
            resource: {
              id: 'res_pub_1',
              title: 'Self-Play Quiz',
              description: '',
              type: 'quiz',
              ownerId: 'usr_teacher_1',
              ownerName: 'Sarah',
              organizationId: 'org_campus',
              status: 'published',
              tags: [],
              createdAt: '',
              updatedAt: '',
              estimatedMinutes: 5,
              questions: [
                {
                  id: 'q_1',
                  type: 'multiple_choice',
                  prompt: 'Self-Play Question Prompt',
                  points: 100,
                  timeLimitSeconds: 30,
                  options: [{ id: 'o1', text: 'Choice Alpha' }],
                },
              ],
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/UNKNOWN9')) {
        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      const { unmount } = render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/learn/activities/res_pub_1']}>
              <Routes>
                <Route path="/learn/activities/:activityId" element={<PlayRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Self-Play Question Prompt')).toBeTruthy();
        expect(screen.getByText('PIN: SELF99')).toBeTruthy();
      });

      unmount();

      // Visiting unknown /play/UNKNOWN9 shows Session Not Found (never QUIZ88)
      const qc2 = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc2}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/play/UNKNOWN9']}>
              <Routes>
                <Route path="/play/:sessionId" element={<PlayRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Session Not Found')).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('renders ResultsPage scorecard cleanly even when participant.answers is omitted after completion', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/sessions/DONE42')) {
        return new Response(
          JSON.stringify({
            id: 'sess_done_42',
            joinCode: 'DONE42',
            resourceId: 'res_bio_1',
            resourceTitle: 'Cell Biology Practice',
            resourceType: 'quiz',
            hostId: 'usr_learner_1',
            hostName: 'Alex Rivera',
            mode: 'live_participant',
            status: 'completed',
            currentQuestionIndex: 0,
            showQuestionAnswers: false,
            showLeaderboard: false,
            participants: {
              p_self: {
                id: 'p_self',
                name: 'Alex Rivera',
                avatar: '🦉',
                score: 100,
                streak: 1,
                accuracyPercent: 100,
                currentQuestionIndex: 0,
                isFinished: true,
                ready: true,
              },
            },
            resource: {
              id: 'res_bio_1',
              title: 'Cell Biology Practice',
              description: '',
              type: 'quiz',
              ownerId: 'usr_teacher_1',
              ownerName: 'Sarah Lin',
              organizationId: 'org_campus',
              status: 'published',
              tags: [],
              estimatedMinutes: 5,
              questions: [
                {
                  id: 'q_res_1',
                  type: 'multiple_choice',
                  prompt: 'Which organelle produces ATP?',
                  options: [{ id: 'a', text: 'Mitochondria' }],
                  points: 100,
                  timeLimitSeconds: 30,
                },
              ],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            settings: {
              shuffleQuestions: false,
              shuffleOptions: true,
              showMemesAndSounds: true,
              timerMultiplier: 1,
            },
            createdAt: new Date().toISOString(),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/results/DONE42?pid=p_self']}>
              <Routes>
                <Route path="/results/:sessionId" element={<ResultsPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText(/Great Effort, Alex Rivera!/i)).toBeTruthy();
        expect(screen.getByText(/Cell Biology Practice/i)).toBeTruthy();
        expect(screen.getByText(/Which organelle produces ATP\?/i)).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('renders HostRoomPage cleanly when session.participants is missing, question has no options, and status is completed', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'tok_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        approvalStatus: 'active',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: JSON.parse(localStorage.getItem('quizbee_v2_user')!),
            permissions: ['content.read', 'session.host', 'session.read', 'report.read'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/HOST99')) {
        return new Response(
          JSON.stringify({
            id: 'sess_host_99',
            joinCode: 'HOST99',
            resourceId: 'res_open_1',
            resourceTitle: 'Open Ended Class Check',
            resourceType: 'quiz',
            hostId: 'usr_teacher_1',
            hostName: 'Sarah Lin',
            mode: 'live_instructor',
            status: 'in_progress',
            currentQuestionIndex: 0,
            showQuestionAnswers: false,
            showLeaderboard: false,
            resource: {
              id: 'res_open_1',
              title: 'Open Ended Class Check',
              description: '',
              type: 'quiz',
              ownerId: 'usr_teacher_1',
              ownerName: 'Sarah Lin',
              organizationId: 'org_campus',
              status: 'published',
              tags: [],
              estimatedMinutes: 5,
              questions: [
                {
                  id: 'q_open_1',
                  type: 'open_ended',
                  prompt: 'Summarize mitosis in one sentence.',
                  options: [],
                  points: 100,
                  timeLimitSeconds: 30,
                },
              ],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            settings: {
              shuffleQuestions: false,
              shuffleOptions: true,
              showMemesAndSounds: true,
              timerMultiplier: 1,
            },
            createdAt: new Date().toISOString(),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/host/HOST99']}>
              <Routes>
                <Route path="/host/:sessionId" element={<HostRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText(/Summarize mitosis in one sentence\./i)).toBeTruthy();
        expect(screen.getByText(/0 of 0 response\(s\) received/i)).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('shows buffering sign for unanswered students and check sign for marked students in HostRoomPage live roster', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'tok_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        approvalStatus: 'active',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: JSON.parse(localStorage.getItem('quizbee_v2_user')!),
            permissions: ['content.read', 'session.host', 'session.read', 'report.read'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/LIVE55')) {
        return new Response(
          JSON.stringify({
            id: 'sess_live_55',
            joinCode: 'LIVE55',
            resourceId: 'res_mcq_1',
            resourceTitle: 'Live Science Quiz',
            resourceType: 'quiz',
            hostId: 'usr_teacher_1',
            hostName: 'Sarah Lin',
            mode: 'live_instructor',
            status: 'in_progress',
            currentQuestionIndex: 0,
            showQuestionAnswers: false,
            showLeaderboard: false,
            participants: {
              p_alice: {
                id: 'p_alice',
                name: 'Alice',
                avatar: '🦊',
                score: 100,
                streak: 1,
                accuracyPercent: 100,
                currentQuestionIndex: 0,
                isFinished: false,
                ready: true,
                answers: {
                  q_live_1: {
                    questionId: 'q_live_1',
                    selectedOptionIds: ['opt_a'],
                    isCorrect: true,
                    pointsEarned: 100,
                    timeSpentSeconds: 8,
                  },
                },
              },
              p_bob: {
                id: 'p_bob',
                name: 'Bob',
                avatar: '🐼',
                score: 0,
                streak: 0,
                accuracyPercent: 0,
                currentQuestionIndex: 0,
                isFinished: false,
                ready: true,
                answers: {},
              },
            },
            resource: {
              id: 'res_mcq_1',
              title: 'Live Science Quiz',
              description: '',
              type: 'quiz',
              ownerId: 'usr_teacher_1',
              ownerName: 'Sarah Lin',
              organizationId: 'org_campus',
              status: 'published',
              tags: [],
              estimatedMinutes: 5,
              questions: [
                {
                  id: 'q_live_1',
                  type: 'multiple_choice',
                  prompt: 'What is H2O?',
                  options: [
                    { id: 'opt_a', text: 'Water', isCorrect: true },
                    { id: 'opt_b', text: 'Helium', isCorrect: false },
                  ],
                  points: 100,
                  timeLimitSeconds: 30,
                },
              ],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            settings: {
              shuffleQuestions: false,
              shuffleOptions: false,
              showMemesAndSounds: true,
              timerMultiplier: 1,
            },
            createdAt: new Date().toISOString(),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/host/LIVE55']}>
              <Routes>
                <Route path="/host/:sessionId" element={<HostRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Live Student Responses')).toBeTruthy();
        expect(screen.getByText('Alice')).toBeTruthy();
        expect(screen.getByText('Bob')).toBeTruthy();
        expect(screen.getByLabelText('Answer marked')).toBeTruthy();
        expect(screen.getByLabelText('Buffering')).toBeTruthy();
        expect(screen.getByText('Marked')).toBeTruthy();
        expect(screen.getByText('Buffering')).toBeTruthy();
      });

      fireEvent.click(screen.getByText('Show Grades'));
      await waitFor(() => {
        expect(screen.getByText(/Opt A · \+100 pts/i)).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('renders real QR code in HostRoomPage lobby and lets unauthenticated mobile students open /join/:code via session.resource', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'tok_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        approvalStatus: 'active',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    const waitingSessionPayload = {
      id: 'sess_wait_77',
      joinCode: 'WAIT77',
      resourceId: 'res_qr_1',
      resourceTitle: 'Physics Motion Check',
      resourceType: 'quiz',
      hostId: 'usr_teacher_1',
      hostName: 'Sarah Lin',
      mode: 'live_instructor',
      status: 'waiting',
      currentQuestionIndex: 0,
      showQuestionAnswers: false,
      showLeaderboard: false,
      participants: {},
      resource: {
        id: 'res_qr_1',
        title: 'Physics Motion Check',
        description: '',
        type: 'quiz',
        ownerId: 'usr_teacher_1',
        ownerName: 'Sarah Lin',
        organizationId: 'org_campus',
        status: 'published',
        tags: [],
        estimatedMinutes: 5,
        questions: [
          {
            id: 'q_qr_1',
            type: 'multiple_choice',
            prompt: 'Unit of force?',
            options: [
              { id: 'opt_n', text: 'Newton' },
              { id: 'opt_j', text: 'Joule' },
            ],
            points: 100,
            timeLimitSeconds: 30,
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      settings: {
        shuffleQuestions: false,
        shuffleOptions: false,
        showMemesAndSounds: true,
        timerMultiplier: 1,
      },
      createdAt: new Date().toISOString(),
    };

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: JSON.parse(localStorage.getItem('quizbee_v2_user')!),
            permissions: ['content.read', 'session.host', 'session.read', 'report.read'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/WAIT77')) {
        return new Response(JSON.stringify(waitingSessionPayload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      const { unmount } = render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/host/WAIT77']}>
              <Routes>
                <Route path="/host/:sessionId" element={<HostRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        const qrSvg = screen.getByRole('img', { name: /Scan QR code to join session WAIT77/i });
        expect(qrSvg.tagName.toLowerCase()).toBe('svg');
        const path = qrSvg.querySelector('path');
        expect(path?.getAttribute('d')?.length).toBeGreaterThan(100);
      });

      fireEvent.click(screen.getByText('Full-Screen QR'));
      await waitFor(() => {
        expect(screen.getByText('Scan to Join Live Class')).toBeTruthy();
        expect(screen.getByText(/\/join\/WAIT77$/i)).toBeTruthy();
        expect(screen.getByText('Download QR')).toBeTruthy();
      });

      unmount();

      // Now simulate an unauthenticated phone student landing directly on /join/WAIT77
      localStorage.clear();
      const qcGuest = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qcGuest}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/join/WAIT77']}>
              <Routes>
                <Route path="/join/:code" element={<LobbyPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Physics Motion Check')).toBeTruthy();
        expect(screen.getByText(/Join Activity Arena/i)).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('renders AiStudioPage, triggers backend AI generation, and supports regenerating single items', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'tok_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        approvalStatus: 'active',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: JSON.parse(localStorage.getItem('quizbee_v2_user')!),
            permissions: ['content.read', 'content.create', 'ai.generate', 'assignment.assign', 'session.host'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/ai/status')) {
        return new Response(
          JSON.stringify({
            configured: false,
            provider: 'builtin',
            model: 'Quizbee-Academic-Synthesizer',
            engineLabel: 'Built-in Academic Synthesizer',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/ai/generate')) {
        return new Response(
          JSON.stringify({
            success: true,
            provider: 'builtin',
            resource: {
              title: 'Photosynthesis AI Check',
              description: 'Generated check',
              questions: [
                {
                  id: 'q_ai_ui_1',
                  type: 'multiple_choice',
                  prompt: 'Where does the light reaction occur?',
                  points: 100,
                  timeLimitSeconds: 30,
                  explanation: 'Occurs across thylakoid membranes.',
                  options: [
                    { id: 'ao1', text: 'Thylakoid membrane', isCorrect: true },
                    { id: 'ao2', text: 'Golgi lumen', isCorrect: false },
                  ],
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/ai/regenerate-question')) {
        return new Response(
          JSON.stringify({
            success: true,
            question: {
              id: 'q_ai_ui_1_regen',
              type: 'multiple_choice',
              prompt: 'Which pigment absorbs sunlight in chloroplasts?',
              points: 100,
              timeLimitSeconds: 30,
              options: [
                { id: 'ao3', text: 'Chlorophyll', isCorrect: true },
                { id: 'ao4', text: 'Hemoglobin', isCorrect: false },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/teacher/ai']}>
              <Routes>
                <Route path="/teacher/ai" element={<AiStudioPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Built-in Academic Synthesizer')).toBeTruthy();
      });

      fireEvent.click(screen.getByText('Generate with AI'));
      await waitFor(() => {
        expect(screen.getByText('Where does the light reaction occur?')).toBeTruthy();
        expect(screen.getByText('Thylakoid membrane')).toBeTruthy();
      });

      fireEvent.click(screen.getByText('Regenerate Item'));
      await waitFor(() => {
        expect(screen.getByText('Which pigment absorbs sunlight in chloroplasts?')).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('freezes host timer and locks student play UI when instructor pauses an active quiz', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'tok_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        approvalStatus: 'active',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    const baseResource = {
      id: 'res_pause_1',
      title: 'Gravity Check',
      description: '',
      type: 'quiz',
      ownerId: 'usr_teacher_1',
      ownerName: 'Sarah Lin',
      organizationId: 'org_campus',
      status: 'published',
      tags: [],
      estimatedMinutes: 5,
      questions: [
        {
          id: 'q_p1',
          type: 'multiple_choice',
          prompt: 'Approximate g on Earth?',
          options: [
            { id: 'pg_1', text: '9.8 m/s^2', isCorrect: true },
            { id: 'pg_2', text: '3.7 m/s^2', isCorrect: false },
          ],
          points: 100,
          timeLimitSeconds: 40,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const runningSession = {
      id: 'sess_pause_1',
      joinCode: 'PAUSE1',
      resourceId: 'res_pause_1',
      resourceTitle: 'Gravity Check',
      resourceType: 'quiz',
      hostId: 'usr_teacher_1',
      hostName: 'Sarah Lin',
      mode: 'live_instructor',
      status: 'in_progress',
      currentQuestionIndex: 0,
      isPaused: false,
      questionStartedAt: new Date().toISOString(),
      remainingSecondsOnPause: 40,
      showQuestionAnswers: false,
      showLeaderboard: false,
      participants: {
        p_stu_1: {
          id: 'p_stu_1',
          name: 'Alex',
          avatar: '🦉',
          score: 0,
          streak: 0,
          accuracyPercent: 0,
          currentQuestionIndex: 0,
          answers: {},
          isFinished: false,
          ready: true,
        },
      },
      resource: baseResource,
      settings: {
        shuffleQuestions: false,
        shuffleOptions: false,
        showMemesAndSounds: true,
        timerMultiplier: 1,
      },
      createdAt: new Date().toISOString(),
    };

    let answerCalled = false;
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: JSON.parse(localStorage.getItem('quizbee_v2_user')!),
            permissions: ['content.read', 'session.host', 'session.read', 'report.read'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/PAUSE1/pause')) {
        return new Response(
          JSON.stringify({
            success: true,
            session: {
              ...runningSession,
              isPaused: true,
              remainingSecondsOnPause: 18,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/PAUSE1/answer')) {
        answerCalled = true;
        return new Response(JSON.stringify({ error: 'Paused' }), { status: 409 });
      }
      if (url.includes('/api/sessions/PAUSE1')) {
        return new Response(JSON.stringify(runningSession), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qcHost = createQuizbeeQueryClient();
      const { unmount } = render(
        <QueryClientProvider client={qcHost}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/host/PAUSE1']}>
              <Routes>
                <Route path="/host/:sessionId" element={<HostRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Pause Quiz')).toBeTruthy();
      });

      fireEvent.click(screen.getByText('Pause Quiz'));
      await waitFor(() => {
        expect(screen.getByText(/Quiz Paused for Students & Teacher Timer \(18s remaining\)/i)).toBeTruthy();
        expect(screen.getByText('PAUSED · 18s')).toBeTruthy();
        expect(screen.getByText('Resume Quiz')).toBeTruthy();
      });

      unmount();

      // Verify student screen when session is paused
      runningSession.isPaused = true;
      runningSession.remainingSecondsOnPause = 18;
      localStorage.clear();
      const qcStudent = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qcStudent}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/play/PAUSE1?pid=p_stu_1']}>
              <Routes>
                <Route path="/play/:sessionId" element={<PlayRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Question Paused by Teacher')).toBeTruthy();
        expect(screen.getByText('PAUSED · 18s')).toBeTruthy();
      });

      fireEvent.click(screen.getByText('9.8 m/s^2'));
      expect(answerCalled).toBe(false);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('allows manual numeric points input instead of dropdown in EditorPage', async () => {
    const originalFetch = global.fetch;
    localStorage.setItem('quizbee_v2_token', 'tok_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        approvalStatus: 'active',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    let savedPoints: number | null = null;
    const sampleRes = {
      id: 'res_edit_pts',
      title: 'Custom Points Quiz',
      description: '',
      type: 'quiz',
      ownerId: 'usr_teacher_1',
      ownerName: 'Sarah Lin',
      organizationId: 'org_campus',
      visibility: 'org',
      status: 'draft',
      tags: [],
      estimatedMinutes: 5,
      questions: [
        {
          id: 'q_pts_1',
          type: 'multiple_choice',
          prompt: 'Boiling point of water at 1 atm?',
          options: [
            { id: 'o1', text: '100 C', isCorrect: true },
            { id: 'o2', text: '50 C', isCorrect: false },
          ],
          points: 100,
          timeLimitSeconds: 30,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: JSON.parse(localStorage.getItem('quizbee_v2_user')!),
            permissions: ['content.read', 'content.create', 'content.edit'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/resources/res_edit_pts') && init?.method === 'PUT') {
        const parsed = JSON.parse(String(init.body || '{}'));
        savedPoints = parsed.questions?.[0]?.points ?? null;
        return new Response(JSON.stringify({ ...sampleRes, ...parsed }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/resources/res_edit_pts')) {
        return new Response(JSON.stringify(sampleRes), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/teacher/editor/res_edit_pts']}>
              <Routes>
                <Route path="/teacher/editor/:resourceId" element={<EditorPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      const pointsInput = (await screen.findByLabelText(/Points/i)) as HTMLInputElement;
      expect(pointsInput.tagName.toLowerCase()).toBe('input');
      expect(pointsInput.type).toBe('number');
      expect(pointsInput.value).toBe('100');

      fireEvent.change(pointsInput, { target: { value: '275' } });
      expect(pointsInput.value).toBe('275');

      fireEvent.click(screen.getByText('Save'));
      await waitFor(() => {
        expect(savedPoints).toBe(275);
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('auto-saves valid quiz edits before opening Deliver modal and renders 0% fallback on empty ReportsPage', async () => {
    localStorage.setItem('quizbee_v2_token', 'tok_teacher_valid');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Prof. Elena Vance',
        email: 'teacher@quizbee.com',
        role: 'teacher',
        organizationId: 'org_campus',
        orgId: 'org_campus',
        permissions: ['content.read', 'content.create', 'content.edit', 'assignment.assign', 'report.read', 'session.host'],
      })
    );

    const sampleRes = {
      id: 'res_deliv_1',
      title: 'Chemistry Exit Ticket',
      description: 'Quick check',
      type: 'quiz',
      ownerId: 'usr_teacher_1',
      ownerName: 'Prof. Elena Vance',
      organizationId: 'org_campus',
      visibility: 'org',
      status: 'published',
      questions: [
        {
          id: 'q_deliv_1',
          type: 'multiple_choice',
          prompt: 'What is H2O?',
          points: 100,
          timeLimitSeconds: 30,
          options: [
            { id: 'o1', text: 'Water', isCorrect: true },
            { id: 'o2', text: 'Peroxide', isCorrect: false },
          ],
        },
      ],
    };

    let putPoints: number | null = null;
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method || 'GET').toUpperCase();
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            id: 'usr_teacher_1',
            name: 'Prof. Elena Vance',
            email: 'teacher@quizbee.com',
            role: 'teacher',
            permissions: ['content.read', 'content.create', 'content.edit', 'assignment.assign', 'report.read', 'session.host'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/resources/res_deliv_1') && method === 'PUT') {
        const body = JSON.parse(String(init?.body || '{}'));
        putPoints = body.questions?.[0]?.points ?? null;
        return new Response(JSON.stringify({ ...sampleRes, ...body }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/resources/res_deliv_1')) {
        return new Response(JSON.stringify(sampleRes), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      const { unmount } = render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/teacher/editor/res_deliv_1']}>
              <Routes>
                <Route path="/teacher/editor/:resourceId" element={<EditorPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      const pts = (await screen.findByLabelText(/Points/i)) as HTMLInputElement;
      fireEvent.change(pts, { target: { value: '150' } });
      fireEvent.click(screen.getByText('Deliver'));

      await waitFor(() => {
        expect(putPoints).toBe(150);
      });
      unmount();

      // Now verify empty ReportsPage displays 0% instead of hardcoded 88%
      const qc2 = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc2}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/teacher/reports']}>
              <Routes>
                <Route path="/teacher/reports" element={<ReportsPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('0%')).toBeTruthy();
        expect(screen.queryByText('88%')).toBeNull();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('renders 4-tier INR Pricing on HomePage, separates clean Signup from Razorpay/Free post-signup Billing, and unlocks exhausted packs via Razorpay', async () => {
    localStorage.clear();

    const qcHome = createQuizbeeQueryClient();
    const { unmount: unmountHome } = render(
      <QueryClientProvider client={qcHome}>
        <QuizbeeProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<HomePage />} />
            </Routes>
          </MemoryRouter>
        </QuizbeeProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText('₹0')).toBeTruthy();
    expect(screen.getByText('5 Quizzes')).toBeTruthy();
    expect(screen.getByText('₹999')).toBeTruthy();
    expect(screen.getByText('35 Quizzes')).toBeTruthy();
    expect(screen.getByText('₹2,499')).toBeTruthy();
    expect(screen.getByText('120 Quizzes')).toBeTruthy();
    expect(screen.getByText('₹4,999')).toBeTruthy();
    expect(screen.getByText('500 Quizzes')).toBeTruthy();
    unmountHome();

    // 1. Verify SignupPage creates account cleanly WITHOUT plan cards on signup and redirects teacher to /teacher/billing?welcome=1
    let registerBody: any = null;
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method || 'GET').toUpperCase();
      if (url.includes('/api/auth/register') && method === 'POST') {
        registerBody = JSON.parse(String(init?.body || '{}'));
        return new Response(
          JSON.stringify({
            success: true,
            token: 'tok_pending_new_teacher',
            user: {
              id: 'usr_new_t1',
              name: registerBody.name,
              email: registerBody.email,
              role: 'teacher',
              approvalStatus: 'pending',
              hasUsedFreePlan: false,
              orgId: 'org_campus',
              organizationId: 'org_campus',
            },
            permissions: ['content.read', 'course.read', 'class.read', 'report.read'],
            rolePortal: '/teacher',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: {
              id: 'usr_new_t1',
              name: 'Neha Verma',
              email: 'neha@academy.in',
              role: 'teacher',
              approvalStatus: 'pending',
              hasUsedFreePlan: false,
              orgId: 'org_campus',
            },
            permissions: ['content.read'],
            subscription: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qcSignup = createQuizbeeQueryClient();
      const { unmount: unmountSignup } = render(
        <QueryClientProvider client={qcSignup}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/signup']}>
              <Routes>
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/teacher/billing" element={<BillingPlanPage layout="teacher" />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      // No Razorpay / plan selection cards inside SignupPage
      expect(screen.queryByTestId('pricing-card-basic')).toBeNull();
      expect(screen.queryByText(/Select Payment/i)).toBeNull();

      fireEvent.click(screen.getByText('Teacher / Educator'));
      fireEvent.change(screen.getByPlaceholderText('Alex Rivera'), {
        target: { value: 'Neha Verma' },
      });
      fireEvent.change(screen.getByPlaceholderText('name@campus.edu'), {
        target: { value: 'neha@academy.in' },
      });
      fireEvent.change(screen.getByPlaceholderText('Minimum 6 characters'), {
        target: { value: 'StrongPass@123' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Create Account & Choose Plan Next/i }));

      await waitFor(() => {
        expect(registerBody).toBeTruthy();
        expect(registerBody.planId).toBeUndefined();
        expect(screen.getByTestId('welcome-plan-banner')).toBeTruthy();
        expect(screen.getByTestId('activate-free-btn')).toBeTruthy();
      });
      unmountSignup();
    } finally {
      global.fetch = originalFetch;
    }

    // 2. Test exhausted Free Starter plan lock UI & Razorpay Sandbox Checkout unlock flow
    localStorage.setItem('quizbee_v2_token', 'tok_free_exhausted');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_free',
        name: 'Anita Sharma',
        email: 'anita@brightcoaching.in',
        role: 'teacher',
        approvalStatus: 'active',
        hasUsedFreePlan: true,
        orgId: 'org_free_1',
        organizationId: 'org_free_1',
      })
    );

    const exhaustedFreeSub = {
      planId: 'free',
      planName: 'Free Starter',
      priceInr: 0,
      status: 'exhausted',
      freePlanClaimed: true,
      purchasedAt: '2026-12-17T00:00:00.000Z',
      limits: { quizzes: 5, classes: 2, courses: 1, sessions: 5, assignments: 8 },
      usage: { quizzes: 5, classes: 1, courses: 1, sessions: 2, assignments: 2 },
      features: {
        allowCourses: true,
        allowCsvExport: false,
        allowAiCourseBuilder: false,
        allowAiReportInsights: false,
      },
      purchaseHistory: [],
    };

    const activeBasicSub = {
      planId: 'basic',
      planName: 'Basic',
      priceInr: 999,
      status: 'active',
      freePlanClaimed: true,
      purchasedAt: '2026-12-17T01:00:00.000Z',
      limits: { quizzes: 35, classes: 5, courses: 3, sessions: 25, assignments: 60 },
      usage: { quizzes: 0, classes: 0, courses: 0, sessions: 0, assignments: 0 },
      features: {
        allowCourses: true,
        allowCsvExport: false,
        allowAiCourseBuilder: false,
        allowAiReportInsights: false,
      },
      purchaseHistory: [],
    };

    let createdOrderPlan: string | null = null;
    let verifiedOrderId: string | null = null;
    const origFetch2 = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method || 'GET').toUpperCase();
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: {
              id: 'usr_teacher_free',
              name: 'Anita Sharma',
              email: 'anita@brightcoaching.in',
              role: 'teacher',
              approvalStatus: 'active',
              hasUsedFreePlan: true,
              orgId: 'org_free_1',
              organizationId: 'org_free_1',
            },
            permissions: ['content.read', 'course.read', 'class.read', 'learn.participate'],
            subscription: verifiedOrderId ? activeBasicSub : exhaustedFreeSub,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/plans/razorpay/order') && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}'));
        createdOrderPlan = body.planId;
        return new Response(
          JSON.stringify({
            success: true,
            orderId: 'order_rzp_test_mock01',
            amountPaise: 99900,
            amountInr: 999,
            currency: 'INR',
            keyId: 'rzp_test_quizbee_sandbox',
            mode: 'sandbox',
            plan: { id: 'basic', name: 'Basic', title: 'Basic Plan', priceInr: 999, priceLabel: '₹999' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/plans/razorpay/sandbox-complete') && method === 'POST') {
        return new Response(
          JSON.stringify({
            success: true,
            razorpay_order_id: 'order_rzp_test_mock01',
            razorpay_payment_id: 'pay_rzp_test_mock01',
            razorpay_signature: 'sig_rzp_mock_valid',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/plans/razorpay/verify') && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}'));
        verifiedOrderId = body.razorpay_order_id;
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Basic Plan (₹999) activated via Razorpay.',
            token: 'tok_basic_active_new',
            subscription: activeBasicSub,
            user: {
              id: 'usr_teacher_free',
              name: 'Anita Sharma',
              email: 'anita@brightcoaching.in',
              role: 'teacher',
              approvalStatus: 'active',
              hasUsedFreePlan: true,
              orgId: 'org_free_1',
            },
            permissions: ['content.read', 'content.create', 'ai.generate', 'class.manage', 'course.manage'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qcBill = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qcBill}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/teacher/billing']}>
              <Routes>
                <Route path="/teacher/billing" element={<BillingPlanPage layout="teacher" />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('plan-exhausted-banner')).toBeTruthy();
        expect(screen.getByText(/Plan Limit Consumed \(5 \/ 5 Quizzes\)/i)).toBeTruthy();
        expect(screen.getByText(/Free Starter Already Used/i)).toBeTruthy();
      });

      fireEvent.click(screen.getByText(/Upgrade to Basic \(₹999\) via Razorpay/i));
      const payBtn = await screen.findByTestId('razorpay-confirm-pay-btn');
      fireEvent.click(payBtn);

      await waitFor(() => {
        expect(createdOrderPlan).toBe('basic');
        expect(verifiedOrderId).toBe('order_rzp_test_mock01');
        expect(screen.queryByTestId('plan-exhausted-banner')).toBeNull();
      });
    } finally {
      global.fetch = origFetch2;
    }
  });

  it('integrates AI homework generation in TeacherAssignmentsPage and AI memory coach in LearnerFlashcardsPage', async () => {
    localStorage.setItem('quizbee_v2_token', 'tok_teacher_valid');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Prof. Sarah Lin',
        email: 'teacher@quizbee.com',
        role: 'teacher',
        approvalStatus: 'active',
        permissions: ['content.read', 'content.create', 'class.read', 'assignment.assign', 'ai.generate'],
      })
    );

    let postedTopic: string | null = null;
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method || 'GET').toUpperCase();
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: { id: 'usr_teacher_1', name: 'Prof. Sarah Lin', role: 'teacher' },
            permissions: ['content.read', 'content.create', 'class.read', 'assignment.assign', 'ai.generate'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/classes')) {
        return new Response(
          JSON.stringify([
            {
              id: 'cls_bio_101',
              name: 'BIO 101',
              subject: 'Biology',
              gradeLevel: 'Undergraduate',
              roster: [{ userId: 'usr_learner_1', name: 'Alex' }],
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/ai/generate') && method === 'POST') {
        const body = JSON.parse(String(init?.body || '{}'));
        postedTopic = body.topic;
        return new Response(
          JSON.stringify({ success: true, assignedCount: 1 }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/resources/res_fc_ai')) {
        return new Response(
          JSON.stringify({
            id: 'res_fc_ai',
            title: 'Cell Organelles',
            type: 'flashcards',
            flashcards: [{ id: 'fc_1', front: 'Mitochondria', back: 'Synthesizes cellular ATP' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/ai/study-coach') && method === 'POST') {
        return new Response(
          JSON.stringify({
            success: true,
            coach: {
              headline: 'Memory Hook: Mitochondria = Mighty Powerhouse',
              guidance: 'Connect Mighty Mitochondria directly to ATP energy molecules.',
              steps: ['Say ATP out loud', 'Sketch a mitochondrion cristae loop', 'Self-test tomorrow'],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc1 = createQuizbeeQueryClient();
      const { unmount } = render(
        <QueryClientProvider client={qc1}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/teacher/assignments']}>
              <Routes>
                <Route path="/teacher/assignments" element={<TeacherAssignmentsPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      const aiBtn = await screen.findByText('AI Generate Homework');
      fireEvent.click(aiBtn);
      const topicInput = screen.getByPlaceholderText(/Newton's Laws/i);
      fireEvent.change(topicInput, { target: { value: 'Enzyme Kinetics Homework' } });
      fireEvent.click(screen.getByText('Generate & Assign Class'));

      await waitFor(() => {
        expect(postedTopic).toBe('Enzyme Kinetics Homework');
      });
      unmount();

      // Learner Flashcards AI Memory Coach
      const qc2 = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc2}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/learn/flashcards/res_fc_ai']}>
              <Routes>
                <Route path="/learn/flashcards/:activityId" element={<LearnerFlashcardsPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      const hookBtn = await screen.findByText('Get AI Memory Hook');
      fireEvent.click(hookBtn);

      await waitFor(() => {
        expect(screen.getByText(/Memory Hook: Mitochondria = Mighty Powerhouse/i)).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('withholds right/wrong feedback & score while attempting quizzes/assignments/courses, then reveals correct count & score only after submission', async () => {
    localStorage.setItem('quizbee_v2_token', 'tok_learner_post_submit');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_learner_1',
        name: 'Alex Rivera',
        email: 'learner@quizbee.com',
        role: 'learner',
      })
    );

    const publicResource = {
      id: 'res_cell_1',
      title: 'Cell Energy Quiz',
      type: 'quiz',
      status: 'published',
      questions: [
        {
          id: 'q_cell_1',
          type: 'multiple_choice',
          prompt: 'Which organelle produces cellular ATP?',
          points: 100,
          timeLimitSeconds: 30,
          options: [
            { id: 'opt_mito', text: 'Mitochondria' },
            { id: 'opt_golgi', text: 'Golgi Body' },
          ],
        },
        {
          id: 'q_cell_2',
          type: 'multiple_choice',
          prompt: 'What is the cell power currency molecule?',
          points: 100,
          timeLimitSeconds: 30,
          options: [
            { id: 'opt_atp', text: 'ATP' },
            { id: 'opt_nacl', text: 'Sodium Chloride' },
          ],
        },
      ],
    };

    const inProgressSession = {
      id: 'sess_self_1',
      joinCode: 'SELF99',
      resourceId: 'res_cell_1',
      resourceTitle: 'Cell Energy Quiz',
      resourceType: 'quiz',
      hostId: 'usr_learner_1',
      mode: 'live_participant',
      selfPlay: true,
      assignmentId: 'asgn_1',
      status: 'in_progress',
      currentQuestionIndex: 0,
      showQuestionAnswers: false,
      showLeaderboard: false,
      participants: {
        p_self: {
          id: 'p_self',
          userId: 'usr_learner_1',
          name: 'Alex Rivera',
          avatar: '🐝',
          answeredCount: 0,
          isFinished: false,
          ready: true,
        },
      },
      resource: publicResource,
    };

    const completedSession = {
      ...inProgressSession,
      status: 'completed',
      participants: {
        p_self: {
          id: 'p_self',
          userId: 'usr_learner_1',
          name: 'Alex Rivera',
          avatar: '🐝',
          score: 125,
          streak: 1,
          accuracyPercent: 50,
          answeredCount: 2,
          currentQuestionIndex: 1,
          answers: {
            q_cell_1: { questionId: 'q_cell_1', selectedOptionIds: ['opt_mito'], isCorrect: true, pointsEarned: 125 },
            q_cell_2: { questionId: 'q_cell_2', selectedOptionIds: ['opt_nacl'], isCorrect: false, pointsEarned: 0 },
          },
          isFinished: true,
          ready: true,
        },
      },
      resource: publicResource,
    };

    let answerCalls = 0;
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method || 'GET').toUpperCase();
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: { id: 'usr_learner_1', name: 'Alex Rivera', role: 'learner' },
            permissions: ['content.read', 'learn.participate'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/self-play') && method === 'POST') {
        localStorage.setItem('quizbee_v2_player_token', 'ptok_self_99');
        localStorage.setItem('quizbee_v2_pid_SELF99', 'p_self');
        return new Response(
          JSON.stringify({
            success: true,
            playerToken: 'ptok_self_99',
            participantId: 'p_self',
            session: inProgressSession,
            resource: publicResource,
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/SELF99/answer') && method === 'POST') {
        answerCalls += 1;
        return new Response(
          JSON.stringify({
            success: true,
            recorded: true,
            needsManualGrading: false,
            answeredCount: answerCalls,
            totalQuestions: 2,
            session: {
              ...inProgressSession,
              participants: {
                p_self: {
                  ...inProgressSession.participants.p_self,
                  answeredCount: answerCalls,
                },
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/SELF99/complete-self') && method === 'POST') {
        return new Response(
          JSON.stringify({
            success: true,
            session: completedSession,
            resource: publicResource,
            report: { id: 'rep_self_99' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/learn/activities/res_cell_1?assignmentId=asgn_1']}>
              <Routes>
                <Route path="/learn/activities/:activityId" element={<PlayRoomPage />} />
                <Route path="/results/:sessionId" element={<ResultsPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      // Q1: click option -> shows neutral "Answer Recorded", NO score / NO right or wrong verdict
      const opt1 = await screen.findByText('Mitochondria');
      fireEvent.click(opt1);

      await waitFor(() => {
        expect(screen.getByTestId('answer-recorded-banner')).toBeTruthy();
        expect(screen.getByText('Answer Recorded')).toBeTruthy();
      });
      expect(screen.queryByText(/Correct! Excellent response\./i)).toBeNull();
      expect(screen.queryByText(/Not quite right this time\./i)).toBeNull();
      expect(screen.queryByText(/\+125 points/i)).toBeNull();
      expect(screen.queryByText(/Score:/i)).toBeNull();

      // Advance to Q2 & answer wrong option -> still stays neutral until full submission
      fireEvent.click(screen.getByText('Next Question'));
      const opt2 = await screen.findByText('Sodium Chloride');
      fireEvent.click(opt2);

      await waitFor(() => {
        expect(screen.getByText('Answer Recorded')).toBeTruthy();
        expect(screen.getByText('Submit Test & View Results')).toBeTruthy();
      });
      expect(screen.queryByText(/Not quite right this time\./i)).toBeNull();

      // Click Submit Test & View Results -> ONLY NOW show how many correct (1 / 2) and total score (125 pts)
      fireEvent.click(screen.getByText('Submit Test & View Results'));

      await waitFor(() => {
        expect(screen.getByTestId('results-correct-count').textContent).toBe('1 / 2');
        expect(screen.getByTestId('results-total-score').textContent).toBe('125 pts');
        expect(screen.getByText('50%')).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });
});
