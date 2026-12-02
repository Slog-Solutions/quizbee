import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const ManagerPortalPage = lazyNamed(() => import('../pages/manager/ManagerPortalPage'), 'ManagerPortalPage');

export const managerRoutes = (
  <Route element={<RequireAuth />}>
    <Route element={<RequireRole allowedRoles={['admin', 'manager']} />}>
      <Route element={<PortalShell bare />}>
        <Route path="/manager" element={<ManagerPortalPage />} />
        <Route path="/manager/assignments" element={<ManagerPortalPage />} />
        <Route path="/manager/reports" element={<ManagerPortalPage />} />
      </Route>
    </Route>
  </Route>
);
