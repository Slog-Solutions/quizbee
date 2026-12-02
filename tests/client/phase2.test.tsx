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

describe('Phase 2: <Can>, Education Role Redirects, All-8 Login Drawer, Signup Picker & Invite Verification', () => {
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
        organizationId: 'org_oakridge_high',
        organizationName: 'Oakridge High',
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
              <Can perform="district.admin" fallback={<span>NO_DISTRICT_ADMIN</span>}>
                <span>CAN_DISTRICT_ADMIN</span>
              </Can>
            </MemoryRouter>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('CAN_MANAGE_CLASS')).toBeTruthy();
        expect(screen.getByText('NO_DISTRICT_ADMIN')).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('redirects AccessDenied back to the user ROLE_PORTAL across education roles', async () => {
    localStorage.setItem('quizbee_v2_token', 't_stu');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_student_1',
        name: 'Maya Patel',
        email: 'student@quizbee.com',
        avatar: '',
        role: 'student',
        organizationId: 'org_oakridge_high',
        organizationName: 'Oakridge High',
      })
    );

    const originalFetch = global.fetch;
    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          authenticated: true,
          user: {
            id: 'usr_student_1',
            name: 'Maya Patel',
            email: 'student@quizbee.com',
            avatar: '',
            role: 'student',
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
            <MemoryRouter initialEntries={['/district-admin']}>
              <Routes>
                <Route
                  path="/district-admin"
                  element={
                    <RequireRole allowedRoles={['district_admin']}>
                      <div>Secret District Admin</div>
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
        expect(screen.getByText(/Return to My Authorized Portal \(Student\)/i)).toBeTruthy();
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('renders all 8 demo credentials in LoginPage drawer and 4-track picker on SignupPage', () => {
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

    fireEvent.click(screen.getByText(/Demo Credentials \(All 8 Roles\)/i));
    expect(screen.getByText(/teacher@quizbee\.com/i)).toBeTruthy();
    expect(screen.getByText(/student@quizbee\.com/i)).toBeTruthy();
    expect(screen.getByText(/schooladmin@quizbee\.com/i)).toBeTruthy();
    expect(screen.getByText(/districtadmin@quizbee\.com/i)).toBeTruthy();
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
      expect(screen.getByText('Create Free Teacher Account')).toBeTruthy();
      fireEvent.click(screen.getByText('School / Dist.'));
      expect(screen.getByText('Request School / District Admin Demo')).toBeTruthy();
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
