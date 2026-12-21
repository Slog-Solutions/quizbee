import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { learnerNavItems } from '../config/nav/learner';
import { lazyNamed } from './lazyNamed';

const JoinPage = lazyNamed(() => import('../pages/learner/JoinPage'), 'JoinPage');
const JoinClassPage = lazyNamed(() => import('../pages/learner/JoinClassPage'), 'JoinClassPage');
const LobbyPage = lazyNamed(() => import('../pages/learner/LobbyPage'), 'LobbyPage');
const LearnerHomePage = lazyNamed(() => import('../pages/learner/LearnerHomePage'), 'LearnerHomePage');
const LearnerClassesPage = lazyNamed(() => import('../pages/learner/LearnerClassesPage'), 'LearnerClassesPage');
const LearnerCoursePage = lazyNamed(() => import('../pages/learner/LearnerCoursePage'), 'LearnerCoursePage');
const LearnerFlashcardsPage = lazyNamed(() => import('../pages/learner/LearnerFlashcardsPage'), 'LearnerFlashcardsPage');
const LearnerHistoryPage = lazyNamed(() => import('../pages/learner/LearnerHistoryPage'), 'LearnerHistoryPage');
const LearnerProfilePage = lazyNamed(() => import('../pages/learner/LearnerProfilePage'), 'LearnerProfilePage');
const PlayRoomPage = lazyNamed(() => import('../pages/live/PlayRoomPage'), 'PlayRoomPage');

export const learnerRoutes = (
  <>
    <Route path="/join" element={<JoinPage />} />
    <Route path="/join/:code" element={<LobbyPage />} />
    <Route path="/join/class" element={<JoinClassPage />} />
    <Route path="/join/class/:classCode" element={<JoinClassPage />} />
    <Route element={<RequireAuth />}>
      <Route element={<RequireRole allowedRoles={['learner', 'teacher', 'admin']} />}>
        <Route
          element={<PortalShell portalTitle="Student Learning Hub" navItems={learnerNavItems} />}
        >
          <Route path="/learn" element={<LearnerHomePage />} />
          <Route path="/learn/classes" element={<LearnerClassesPage />} />
          <Route path="/learn/join-class" element={<LearnerClassesPage />} />
          <Route path="/learn/courses/:courseId" element={<LearnerCoursePage />} />
          <Route path="/learn/flashcards/:activityId" element={<LearnerFlashcardsPage />} />
          <Route path="/learn/history" element={<LearnerHistoryPage />} />
          <Route path="/learn/profile" element={<LearnerProfilePage />} />
        </Route>
        <Route path="/learn/activities/:activityId" element={<PlayRoomPage />} />
      </Route>
    </Route>
  </>
);
