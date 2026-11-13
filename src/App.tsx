import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QuizbeeProvider } from './context/QuizbeeContext';
import { ToastContainer } from './components/common/Toast';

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

// Admin / Trainer Workspace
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

          {/* Admin / Trainer Workspace */}
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/app/create" element={<LibraryPage />} />
          <Route path="/app/ai-studio" element={<AiStudioPage />} />
          <Route path="/app/library" element={<LibraryPage />} />
          <Route path="/app/library/:resourceId" element={<EditorPage />} />
          <Route path="/app/editor/:resourceId" element={<EditorPage />} />
          <Route path="/app/courses" element={<CoursesPage />} />
          <Route path="/app/courses/:courseId" element={<CourseDetailPage />} />
          <Route path="/app/groups" element={<GroupsPage />} />
          <Route path="/app/groups/:groupId" element={<GroupDetailPage />} />
          <Route path="/app/teams" element={<GroupsPage />} />
          <Route path="/app/sessions" element={<SessionsPage />} />
          <Route path="/app/reports" element={<ReportsPage />} />
          <Route path="/app/reports/:reportId" element={<ReportDetailPage />} />
          <Route path="/app/manage-members" element={<ManageMembersPage />} />
          <Route path="/app/integrations" element={<IntegrationsPage />} />
          <Route path="/app/settings" element={<SettingsPage />} />
          <Route path="/app/billing" element={<BillingPage />} />
          <Route path="/app/roleplay" element={<RoleplayPage />} />

          {/* Learner Experience */}
          <Route path="/join" element={<JoinPage />} />
          <Route path="/join/:code" element={<LobbyPage />} />
          <Route path="/learn" element={<LearnerHomePage />} />
          <Route path="/learn/activities/:activityId" element={<PlayRoomPage />} />
          <Route path="/learn/courses/:courseId" element={<LearnerCoursePage />} />
          <Route path="/learn/history" element={<LearnerHistoryPage />} />
          <Route path="/learn/profile" element={<LearnerProfilePage />} />

          {/* Live Delivery Arena */}
          <Route path="/host/:sessionId" element={<HostRoomPage />} />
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

