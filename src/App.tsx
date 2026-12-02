import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QuizbeeProvider } from './context/QuizbeeContext';
import { ToastContainer } from './components/common/Toast';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { RoleGuard } from './components/auth/RoleGuard';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { PlatformPage } from './pages/public/PlatformPage';
import { SolutionsPage } from './pages/public/SolutionsPage';
import { SolutionDetailPage } from './pages/public/SolutionDetailPage';
import { PricingPage } from './pages/public/PricingPage';
import { CustomersPage } from './pages/public/CustomersPage';
import { CustomerDetailPage } from './pages/public/CustomerDetailPage';
import { ResourcesPage } from './pages/public/ResourcesPage';
import { BlogIndexPage } from './pages/public/BlogIndexPage';
import { BlogPostPage } from './pages/public/BlogPostPage';
import { WebinarsPage } from './pages/public/WebinarsPage';
import { WebinarDetailPage } from './pages/public/WebinarDetailPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { HelpPage } from './pages/public/HelpPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { TermsPage } from './pages/public/TermsPage';

// Auth & Onboarding
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { OnboardingPage } from './pages/auth/OnboardingPage';

// Admin Portal (Dedicated /admin)
import { AdminPortalPage } from './pages/admin/AdminPortalPage';

// Manager Portal (Dedicated /manager)
import { ManagerPortalPage } from './pages/manager/ManagerPortalPage';

// Trainer Workspace Pages
import { DashboardPage } from './pages/app/DashboardPage';
import { AiStudioPage } from './pages/app/AiStudioPage';
import { LibraryPage } from './pages/app/LibraryPage';
import { EditorPage } from './pages/app/EditorPage';
import { CoursesPage } from './pages/app/CoursesPage';
import { CourseDetailPage } from './pages/app/CourseDetailPage';
import { GroupsPage } from './pages/app/GroupsPage';
import { GroupDetailPage } from './pages/app/GroupDetailPage';
import { SessionsPage } from './pages/app/SessionsPage';
import { ReportsPage } from './pages/app/ReportsPage';
import { ReportDetailPage } from './pages/app/ReportDetailPage';
import { ManageMembersPage } from './pages/app/ManageMembersPage';
import { IntegrationsPage } from './pages/app/IntegrationsPage';
import { SettingsPage } from './pages/app/SettingsPage';
import { BillingPage } from './pages/app/BillingPage';
import { RoleplayPage } from './pages/app/RoleplayPage';

// Learner Experience
import { JoinPage } from './pages/learner/JoinPage';
import { LobbyPage } from './pages/learner/LobbyPage';
import { LearnerHomePage } from './pages/learner/LearnerHomePage';
import { LearnerCoursePage } from './pages/learner/LearnerCoursePage';
import { LearnerHistoryPage } from './pages/learner/LearnerHistoryPage';
import { LearnerProfilePage } from './pages/learner/LearnerProfilePage';

// Live Delivery Screens
import { HostRoomPage } from './pages/live/HostRoomPage';
import { PlayRoomPage } from './pages/live/PlayRoomPage';
import { ResultsPage } from './pages/live/ResultsPage';

export const App: React.FC = () => {
  return (
    <QuizbeeProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Marketing Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/platform" element={<PlatformPage />} />
          <Route path="/solutions" element={<SolutionsPage />} />
          <Route path="/solutions/:slug" element={<SolutionDetailPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/:slug" element={<CustomerDetailPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/resources/blog" element={<BlogIndexPage />} />
          <Route path="/resources/blog/:slug" element={<BlogPostPage />} />
          <Route path="/resources/webinars" element={<WebinarsPage />} />
          <Route path="/resources/webinars/:slug" element={<WebinarDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* Authentication & Onboarding */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/onboarding/*" element={<OnboardingPage />} />
          <Route path="/invite/:token" element={<JoinPage />} />

          {/* ======================================================== */}
          {/* 1. SUPER ADMIN PORTAL (Dedicated /admin/* namespace)      */}
          {/* ======================================================== */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin']}>
                  <AdminPortalPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/members"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin']}>
                  <ManageMembersPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/integrations"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin']}>
                  <IntegrationsPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin']}>
                  <SettingsPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/billing"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin']}>
                  <BillingPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* ======================================================== */}
          {/* 2. MANAGER PORTAL (Dedicated /manager/* namespace)        */}
          {/* ======================================================== */}
          <Route
            path="/manager"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'manager']}>
                  <ManagerPortalPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager/assignments"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'manager']}>
                  <ManagerPortalPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager/reports"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'manager']}>
                  <ManagerPortalPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* ======================================================== */}
          {/* 3. TRAINER / CREATOR PORTAL (Dedicated /trainer/*)        */}
          {/* ======================================================== */}
          <Route
            path="/trainer"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <DashboardPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/ai-studio"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <AiStudioPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/library"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <LibraryPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/library/:resourceId"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <EditorPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/editor/:resourceId"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <EditorPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/courses"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <CoursesPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/courses/:courseId"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <CourseDetailPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/groups"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <GroupsPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/groups/:groupId"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <GroupDetailPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/sessions"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <SessionsPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/reports"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <ReportsPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/reports/:reportId"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <ReportDetailPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/roleplay"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <RoleplayPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />

          {/* Legacy /app/* redirects to dedicated role portals */}
          <Route path="/app" element={<Navigate to="/trainer" replace />} />
          <Route path="/app/manage-members" element={<Navigate to="/admin/members" replace />} />
          <Route path="/app/integrations" element={<Navigate to="/admin/integrations" replace />} />
          <Route path="/app/settings" element={<Navigate to="/admin/settings" replace />} />
          <Route path="/app/billing" element={<Navigate to="/admin/billing" replace />} />
          <Route path="/app/create" element={<Navigate to="/trainer/library" replace />} />
          <Route path="/app/ai-studio" element={<Navigate to="/trainer/ai-studio" replace />} />
          <Route path="/app/library" element={<Navigate to="/trainer/library" replace />} />
          <Route path="/app/courses" element={<Navigate to="/trainer/courses" replace />} />
          <Route path="/app/groups" element={<Navigate to="/trainer/groups" replace />} />
          <Route path="/app/sessions" element={<Navigate to="/trainer/sessions" replace />} />
          <Route path="/app/reports" element={<Navigate to="/trainer/reports" replace />} />
          <Route path="/app/roleplay" element={<Navigate to="/trainer/roleplay" replace />} />
          <Route path="/app/*" element={<Navigate to="/trainer" replace />} />

          {/* ======================================================== */}
          {/* 4. LEARNER EXPERIENCE (Guarded for Authenticated Users)   */}
          {/* ======================================================== */}
          <Route path="/join" element={<JoinPage />} />
          <Route path="/join/:code" element={<LobbyPage />} />
          <Route
            path="/learn"
            element={
              <ProtectedRoute>
                <LearnerHomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learn/activities/:activityId"
            element={
              <ProtectedRoute>
                <PlayRoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learn/courses/:courseId"
            element={
              <ProtectedRoute>
                <LearnerCoursePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learn/history"
            element={
              <ProtectedRoute>
                <LearnerHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learn/profile"
            element={
              <ProtectedRoute>
                <LearnerProfilePage />
              </ProtectedRoute>
            }
          />

          {/* ======================================================== */}
          {/* 5. LIVE DELIVERY ARENA                                   */}
          {/* Host room is strictly guarded for Trainer & Admin        */}
          {/* ======================================================== */}
          <Route
            path="/host/:sessionId"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRoles={['admin', 'trainer']}>
                  <HostRoomPage />
                </RoleGuard>
              </ProtectedRoute>
            }
          />
          <Route path="/play/:sessionId" element={<PlayRoomPage />} />
          <Route path="/results/:sessionId" element={<ResultsPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* Global Toast Alerts */}
        <ToastContainer />
      </BrowserRouter>
    </QuizbeeProvider>
  );
};

export default App;
