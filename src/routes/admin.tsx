import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const AdminPortalPage = lazyNamed(() => import('../pages/admin/AdminPortalPage'), 'AdminPortalPage');
const ManageMembersPage = lazyNamed(() => import('../pages/app/ManageMembersPage'), 'ManageMembersPage');
const IntegrationsPage = lazyNamed(() => import('../pages/app/IntegrationsPage'), 'IntegrationsPage');
const SettingsPage = lazyNamed(() => import('../pages/app/SettingsPage'), 'SettingsPage');
const BillingPage = lazyNamed(() => import('../pages/app/BillingPage'), 'BillingPage');

export const adminRoutes = (
  <Route element={<RequireAuth />}>
    <Route element={<RequireRole allowedRoles={['admin']} />}>
      <Route element={<PortalShell bare />}>
        <Route path="/admin" element={<AdminPortalPage />} />
        <Route path="/admin/members" element={<ManageMembersPage />} />
        <Route path="/admin/integrations" element={<IntegrationsPage />} />
        <Route path="/admin/settings" element={<SettingsPage />} />
        <Route path="/admin/billing" element={<BillingPage />} />
      </Route>
    </Route>
  </Route>
);
