import { Navigate, Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const DashboardPage = lazyNamed(() => import('../pages/app/DashboardPage'), 'DashboardPage');
const AiStudioPage = lazyNamed(() => import('../pages/app/AiStudioPage'), 'AiStudioPage');
const LibraryPage = lazyNamed(() => import('../pages/app/LibraryPage'), 'LibraryPage');
const EditorPage = lazyNamed(() => import('../pages/editor/EditorPage'), 'EditorPage');
const CoursesPage = lazyNamed(() => import('../pages/app/CoursesPage'), 'CoursesPage');
const CourseDetailPage = lazyNamed(() => import('../pages/app/CourseDetailPage'), 'CourseDetailPage');
const GroupsPage = lazyNamed(() => import('../pages/app/GroupsPage'), 'GroupsPage');
const GroupDetailPage = lazyNamed(() => import('../pages/app/GroupDetailPage'), 'GroupDetailPage');
const SessionsPage = lazyNamed(() => import('../pages/app/SessionsPage'), 'SessionsPage');
const ReportsPage = lazyNamed(() => import('../pages/app/ReportsPage'), 'ReportsPage');
const ReportDetailPage = lazyNamed(() => import('../pages/app/ReportDetailPage'), 'ReportDetailPage');
const RoleplayPage = lazyNamed(() => import('../pages/app/RoleplayPage'), 'RoleplayPage');

export const trainerRoutes = (
  <>
    <Route element={<RequireAuth />}>
      <Route element={<RequireRole allowedRoles={['admin', 'trainer']} />}>
        <Route element={<PortalShell bare />}>
          <Route path="/trainer" element={<DashboardPage />} />
          <Route path="/trainer/ai-studio" element={<AiStudioPage />} />
          <Route path="/trainer/library" element={<LibraryPage />} />
          <Route path="/trainer/library/:resourceId" element={<EditorPage />} />
          <Route path="/trainer/editor/:resourceId" element={<EditorPage />} />
          <Route path="/trainer/courses" element={<CoursesPage />} />
          <Route path="/trainer/courses/:courseId" element={<CourseDetailPage />} />
          <Route path="/trainer/groups" element={<GroupsPage />} />
          <Route path="/trainer/groups/:groupId" element={<GroupDetailPage />} />
          <Route path="/trainer/sessions" element={<SessionsPage />} />
          <Route path="/trainer/reports" element={<ReportsPage />} />
          <Route path="/trainer/reports/:reportId" element={<ReportDetailPage />} />
          <Route path="/trainer/roleplay" element={<RoleplayPage />} />
        </Route>
      </Route>
    </Route>

    {/* Legacy /app/* redirects */}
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
  </>
);
