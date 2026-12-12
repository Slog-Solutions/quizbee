import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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
import { HostRoomPage } from '../../src/pages/live/HostRoomPage';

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
          <MemoryRouter initialEntries={['/trainer']}>
            <Routes>
              <Route path="/login" element={<div data-testid="login-page">Login Screen</div>} />
              <Route element={<RequireAuth />}>
                <Route path="/trainer" element={<div>Secret Trainer Dashboard</div>} />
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
              ownerId: 'usr_trainer_1',
              ownerName: 'Marcus',
              organizationId: 'org_acme',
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

  it('HostRoomPage renders cleanly even when session.participants is missing or undefined', async () => {
    setAuthToken('valid_token_host');
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: {
              id: 'usr_trainer_1',
              name: 'Marcus Trainer',
              email: 'trainer@quizbee.com',
              avatar: '',
              role: 'trainer',
              organizationId: 'org_acme',
              organizationName: 'Acme',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/sessions/J5PQRX')) {
        return new Response(
          JSON.stringify({
            id: 'sess_j5pqrx',
            joinCode: 'J5PQRX',
            resourceId: 'res_pub_1',
            resourceTitle: 'Host Crash Regression Quiz',
            resourceType: 'quiz',
            hostId: 'usr_trainer_1',
            hostName: 'Marcus Trainer',
            mode: 'live_instructor',
            status: 'waiting',
            currentQuestionIndex: 0,
            showQuestionAnswers: false,
            showLeaderboard: false,
            // Intentionally omit `participants` to simulate unmigrated MongoDB lean docs
            settings: { shuffleQuestions: false, shuffleOptions: true, showMemesAndSounds: true, timerMultiplier: 1 },
            createdAt: new Date().toISOString(),
            resource: {
              id: 'res_pub_1',
              title: 'Host Crash Regression Quiz',
              description: '',
              type: 'quiz',
              ownerId: 'usr_trainer_1',
              ownerName: 'Marcus Trainer',
              organizationId: 'org_acme',
              status: 'published',
              tags: [],
              createdAt: '',
              updatedAt: '',
              estimatedMinutes: 5,
              questions: [
                {
                  id: 'q_1',
                  type: 'multiple_choice',
                  prompt: 'First Host Question',
                  points: 100,
                  timeLimitSeconds: 30,
                  options: [{ id: 'o1', text: 'Option A', isCorrect: true }],
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/host/J5PQRX']}>
              <Routes>
                <Route path="/host/:sessionId" element={<HostRoomPage />} />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Host Crash Regression Quiz')).toBeTruthy();
        expect(screen.getByText('Joined Participants (0)')).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });
});
