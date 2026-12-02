import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { PortalShell } from '../layouts/PortalShell';
import { PublicLayout } from '../layouts/PublicLayout';
import { lazyNamed } from './lazyNamed';

const JoinPage = lazyNamed(() => import('../pages/learner/JoinPage'), 'JoinPage');
const LobbyPage = lazyNamed(() => import('../pages/learner/LobbyPage'), 'LobbyPage');
const LearnerHomePage = lazyNamed(() => import('../pages/learner/LearnerHomePage'), 'LearnerHomePage');
const LearnerCoursePage = lazyNamed(() => import('../pages/learner/LearnerCoursePage'), 'LearnerCoursePage');
const LearnerHistoryPage = lazyNamed(() => import('../pages/learner/LearnerHistoryPage'), 'LearnerHistoryPage');
const LearnerProfilePage = lazyNamed(() => import('../pages/learner/LearnerProfilePage'), 'LearnerProfilePage');
const PlayRoomPage = lazyNamed(() => import('../pages/live/PlayRoomPage'), 'PlayRoomPage');

export const learnerRoutes = (
  <>
    <Route element={<PublicLayout />}>
      <Route path="/join" element={<JoinPage />} />
      <Route path="/join/:code" element={<LobbyPage />} />
    </Route>

    <Route element={<RequireAuth />}>
      <Route element={<PortalShell bare />}>
        <Route path="/learn" element={<LearnerHomePage />} />
        <Route path="/learn/activities/:activityId" element={<PlayRoomPage />} />
        <Route path="/learn/courses/:courseId" element={<LearnerCoursePage />} />
        <Route path="/learn/history" element={<LearnerHistoryPage />} />
        <Route path="/learn/profile" element={<LearnerProfilePage />} />
      </Route>
    </Route>
  </>
);
