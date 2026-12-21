import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const DashboardPage = lazyNamed(() => import('../pages/app/DashboardPage'), 'DashboardPage');
const TeacherClassesPage = lazyNamed(() => import('../pages/app/TeacherClassesPage'), 'TeacherClassesPage');
const LibraryPage = lazyNamed(() => import('../pages/app/LibraryPage'), 'LibraryPage');
const EditorPage = lazyNamed(() => import('../pages/editor/EditorPage'), 'EditorPage');
const CoursesPage = lazyNamed(() => import('../pages/app/CoursesPage'), 'CoursesPage');
const CourseDetailPage = lazyNamed(() => import('../pages/app/CourseDetailPage'), 'CourseDetailPage');
const TeacherAssignmentsPage = lazyNamed(() => import('../pages/app/TeacherAssignmentsPage'), 'TeacherAssignmentsPage');
const AiStudioPage = lazyNamed(() => import('../pages/app/AiStudioPage'), 'AiStudioPage');
const SessionsPage = lazyNamed(() => import('../pages/app/SessionsPage'), 'SessionsPage');
const ReportsPage = lazyNamed(() => import('../pages/app/ReportsPage'), 'ReportsPage');
const ReportDetailPage = lazyNamed(() => import('../pages/app/ReportDetailPage'), 'ReportDetailPage');
const BillingPlanPage = lazyNamed(() => import('../pages/app/BillingPlanPage'), 'BillingPlanPage');

export const teacherRoutes = (
  <Route element={<RequireAuth />}>
    <Route element={<RequireRole allowedRoles={['admin', 'teacher']} />}>
      <Route element={<PortalShell bare />}>
        <Route path="/teacher" element={<DashboardPage />} />
        <Route path="/teacher/classes" element={<TeacherClassesPage />} />
        <Route path="/teacher/classes/:classId" element={<TeacherClassesPage />} />
        <Route path="/teacher/library" element={<LibraryPage />} />
        <Route path="/teacher/editor/:resourceId" element={<EditorPage />} />
        <Route path="/teacher/courses" element={<CoursesPage />} />
        <Route path="/teacher/courses/:courseId" element={<CourseDetailPage />} />
        <Route path="/teacher/assignments" element={<TeacherAssignmentsPage />} />
        <Route path="/teacher/ai" element={<AiStudioPage />} />
        <Route path="/teacher/ai-studio" element={<AiStudioPage />} />
        <Route path="/teacher/sessions" element={<SessionsPage />} />
        <Route path="/teacher/reports" element={<ReportsPage />} />
        <Route path="/teacher/reports/:reportId" element={<ReportDetailPage />} />
        <Route path="/teacher/billing" element={<BillingPlanPage layout="teacher" />} />
      </Route>
    </Route>
  </Route>
);
