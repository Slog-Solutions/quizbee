import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const TeacherPortalPage = lazyNamed(
  () => import('../pages/education/TeacherPortalPage'),
  'TeacherPortalPage'
);
const EditorPage = lazyNamed(() => import('../pages/editor/EditorPage'), 'EditorPage');
const AiStudioPage = lazyNamed(() => import('../pages/app/AiStudioPage'), 'AiStudioPage');

export const teacherRoutes = (
  <Route element={<RequireAuth />}>
    <Route element={<RequireRole allowedRoles={['teacher', 'school_admin', 'district_admin']} />}>
      <Route element={<PortalShell bare />}>
        <Route path="/teacher" element={<TeacherPortalPage section="home" />} />
        <Route path="/teacher/explore" element={<TeacherPortalPage section="explore" />} />
        <Route path="/teacher/explore/:subject" element={<TeacherPortalPage section="explore" />} />
        <Route path="/teacher/library" element={<TeacherPortalPage section="library" />} />
        <Route
          path="/teacher/library/collections/:id"
          element={<TeacherPortalPage section="collection" />}
        />
        <Route path="/teacher/activity/:id" element={<TeacherPortalPage section="activity" />} />
        <Route path="/teacher/create" element={<TeacherPortalPage section="create" />} />
        <Route path="/teacher/editor/:resourceId" element={<EditorPage />} />
        <Route path="/teacher/ai" element={<AiStudioPage />} />
        <Route path="/teacher/ai/:generator" element={<AiStudioPage />} />
        <Route path="/teacher/classes" element={<TeacherPortalPage section="classes" />} />
        <Route path="/teacher/classes/:id" element={<TeacherPortalPage section="class-detail" />} />
        <Route
          path="/teacher/classes/:id/students/:studentId"
          element={<TeacherPortalPage section="student-detail" />}
        />
        <Route
          path="/teacher/assign/:activityId"
          element={<TeacherPortalPage section="assign" />}
        />
        <Route path="/teacher/sessions" element={<TeacherPortalPage section="sessions" />} />
        <Route path="/teacher/reports" element={<TeacherPortalPage section="reports" />} />
        <Route path="/teacher/reports/:id" element={<TeacherPortalPage section="report-detail" />} />
        <Route
          path="/teacher/reports/:id/students/:pid"
          element={<TeacherPortalPage section="student-report" />}
        />
        <Route
          path="/teacher/accommodations"
          element={<TeacherPortalPage section="accommodations" />}
        />
        <Route path="/teacher/settings" element={<TeacherPortalPage section="settings" />} />
        <Route
          path="/teacher/settings/integrations"
          element={<TeacherPortalPage section="integrations" />}
        />
        <Route path="/teacher/upgrade" element={<TeacherPortalPage section="upgrade" />} />
      </Route>
    </Route>
  </Route>
);
