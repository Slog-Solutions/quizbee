import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQuizbeeQueryClient } from '../../src/lib/queryClient';
import { QuizbeeProvider } from '../../src/context/QuizbeeContext';
import { AuthProvider } from '../../src/context/AuthContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { Can } from '../../src/components/auth/Can';
import { RequireRole } from '../../src/components/auth/RoleGuard';
import { InviteAcceptPage } from '../../src/pages/auth/InviteAcceptPage';
import { LoginPage } from '../../src/pages/auth/LoginPage';
import { SignupPage } from '../../src/pages/auth/SignupPage';

describe('Phase 2: <Can>, 3-Role Redirects, 3-Role Login Drawer, 2-Track Signup & Invite Verification', () => {
  it('renders children inside <Can> only when authenticated user holds required permissions', async () => {
    localStorage.setItem('quizbee_v2_token', 't_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    const originalFetch = global.fetch;
    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          authenticated: true,
          user: {
            id: 'usr_teacher_1',
            name: 'Sarah Lin',
            email: 'teacher@quizbee.com',
            avatar: '',
            role: 'teacher',
            organizationId: 'org_oakridge_high',
            organizationName: 'Oakridge High',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter>
              <Can perform="class.manage" fallback={<span>NO_CLASS</span>}>
                <span>CAN_MANAGE_CLASS</span>
              </Can>
              <Can perform="org.users.authorize" fallback={<span>NO_ADMIN_AUTH</span>}>
                <span>CAN_ADMIN_AUTH</span>
              </Can>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('CAN_MANAGE_CLASS')).toBeTruthy();
        expect(screen.getByText('NO_ADMIN_AUTH')).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('redirects AccessDenied back to the user ROLE_PORTAL across campus roles', async () => {
    localStorage.setItem('quizbee_v2_token', 't_stu');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_learner_1',
        name: 'Alex Rivera',
        email: 'learner@quizbee.com',
        avatar: '',
        role: 'learner',
        organizationId: 'org_campus',
        organizationName: 'Oakridge College',
      })
    );

    const originalFetch = global.fetch;
    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          authenticated: true,
          user: {
            id: 'usr_learner_1',
            name: 'Alex Rivera',
            email: 'learner@quizbee.com',
            avatar: '',
            role: 'learner',
            organizationId: 'org_campus',
            organizationName: 'Oakridge College',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <MemoryRouter initialEntries={['/admin']}>
              <Routes>
                <Route
                  path="/admin"
                  element={
                    <RequireRole allowedRoles={['admin']}>
                      <div>Secret Admin Portal</div>
                    </RequireRole>
                  }
                />
              </Routes>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText(/Access Denied/i)).toBeTruthy();
        expect(screen.getByText(/Return to My Authorized Portal \(Learner\)/i)).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('renders only the 3 school/college demo credentials in LoginPage drawer and 2-track picker on SignupPage', () => {
    const qc = createQuizbeeQueryClient();
    const { unmount } = render(
      <QueryClientProvider client={qc}>
        <QuizbeeProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </QuizbeeProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText(/admin@quizbee\.com/i)).toBeTruthy();
    expect(screen.getByText(/teacher@quizbee\.com/i)).toBeTruthy();
    expect(screen.getByText(/learner@quizbee\.com/i)).toBeTruthy();
    expect(screen.queryByText(/trainer@quizbee\.com/i)).toBeNull();
    expect(screen.queryByText(/manager@quizbee\.com/i)).toBeNull();
    expect(screen.queryByText(/schooladmin@quizbee\.com/i)).toBeNull();
    expect(screen.queryByText(/districtadmin@quizbee\.com/i)).toBeNull();
    unmount();

    const originalFetch = global.fetch;
    global.fetch = vi.fn(async () =>
      new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    ) as any;

    try {
      render(
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <SignupPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      );
      expect(screen.getByText('Create Student Account')).toBeTruthy();
      fireEvent.click(screen.getByText('Teacher / Educator'));
      expect(screen.getByText('Create Account & Choose Plan Next')).toBeTruthy();
      expect(screen.queryByText('For Business')).toBeNull();
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('validates InviteAcceptPage against GET /api/invites/:token', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          valid: true,
          email: 'invited.teacher@oakridge.edu',
          name: 'Alex Teacher',
          role: 'teacher',
          organizationName: 'Oakridge High School',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as any;

    try {
      render(
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/invite/inv_token_123456']}>
              <Routes>
                <Route path="/invite/:token" element={<InviteAcceptPage />} />
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      );

      await waitFor(() => {
        expect(screen.getByText(/Oakridge High School/i)).toBeTruthy();
        expect((screen.getByDisplayValue('invited.teacher@oakridge.edu') as HTMLInputElement).readOnly).toBe(true);
      });
    } finally {
      global.fetch = originalFetch;
    }
  });
});
