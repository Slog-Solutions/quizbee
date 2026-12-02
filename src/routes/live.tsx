import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { LiveLayout } from '../layouts/LiveLayout';
import { lazyNamed } from './lazyNamed';

const HostRoomPage = lazyNamed(() => import('../pages/live/HostRoomPage'), 'HostRoomPage');
const PlayRoomPage = lazyNamed(() => import('../pages/live/PlayRoomPage'), 'PlayRoomPage');
const ResultsPage = lazyNamed(() => import('../pages/live/ResultsPage'), 'ResultsPage');

export const liveRoutes = (
  <Route element={<LiveLayout />}>
    <Route element={<RequireAuth />}>
      <Route element={<RequireRole allowedRoles={['admin', 'trainer', 'teacher', 'school_admin', 'district_admin']} />}>
        <Route path="/host/:sessionId" element={<HostRoomPage />} />
      </Route>
    </Route>
    <Route path="/play/:sessionId" element={<PlayRoomPage />} />
    <Route path="/results/:sessionId" element={<ResultsPage />} />
  </Route>
);
