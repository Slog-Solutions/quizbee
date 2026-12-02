import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { PublicLayout } from '../layouts/PublicLayout';
import { lazyNamed } from './lazyNamed';

const StudentPortalPage = lazyNamed(
  () => import('../pages/education/StudentPortalPage'),
  'StudentPortalPage'
);
const JoinClassPage = lazyNamed(() => import('../pages/learner/JoinClassPage'), 'JoinClassPage');

export const studentRoutes = (
  <>
    <Route element={<PublicLayout />}>
      <Route path="/join/class" element={<JoinClassPage />} />
      <Route path="/join/class/:classCode" element={<JoinClassPage />} />
    </Route>

    <Route element={<RequireAuth />}>
      <Route element={<RequireRole allowedRoles={['student', 'learner']} />}>
        <Route element={<PortalShell bare />}>
          <Route path="/student" element={<StudentPortalPage section="home" />} />
          <Route path="/student/assignments" element={<StudentPortalPage section="assignments" />} />
          <Route
            path="/student/assignments/:id"
            element={<StudentPortalPage section="assignment-detail" />}
          />
          <Route path="/student/classes" element={<StudentPortalPage section="classes" />} />
          <Route path="/student/classes/:id" element={<StudentPortalPage section="class-detail" />} />
          <Route path="/student/join-class" element={<JoinClassPage />} />
          <Route path="/student/history" element={<StudentPortalPage section="history" />} />
          <Route
            path="/student/history/:attemptId"
            element={<StudentPortalPage section="attempt-detail" />}
          />
          <Route
            path="/student/flashcards/:activityId"
            element={<StudentPortalPage section="flashcards" />}
          />
          <Route path="/student/avatar" element={<StudentPortalPage section="avatar" />} />
          <Route path="/student/profile" element={<StudentPortalPage section="profile" />} />
        </Route>
      </Route>
    </Route>
  </>
);
