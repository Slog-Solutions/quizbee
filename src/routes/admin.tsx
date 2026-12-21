import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const AdminPortalPage = lazyNamed(() => import('../pages/admin/AdminPortalPage'), 'AdminPortalPage');
const AdminProgressPage = lazyNamed(() => import('../pages/admin/AdminProgressPage'), 'AdminProgressPage');
const ManageMembersPage = lazyNamed(() => import('../pages/app/ManageMembersPage'), 'ManageMembersPage');
const SettingsPage = lazyNamed(() => import('../pages/app/SettingsPage'), 'SettingsPage');
const BillingPlanPage = lazyNamed(() => import('../pages/app/BillingPlanPage'), 'BillingPlanPage');

export const adminRoutes = (
  <Route element={<RequireAuth />}>
    <Route element={<RequireRole allowedRoles={['admin']} />}>
      <Route element={<PortalShell bare />}>
        <Route path="/admin" element={<AdminPortalPage />} />
        <Route path="/admin/members" element={<ManageMembersPage />} />
        <Route path="/admin/teachers" element={<ManageMembersPage />} />
        <Route path="/admin/progress" element={<AdminProgressPage mode="progress" />} />
        <Route path="/admin/audit" element={<AdminProgressPage mode="audit" />} />
        <Route path="/admin/settings" element={<SettingsPage />} />
        <Route path="/admin/billing" element={<BillingPlanPage layout="admin" />} />
      </Route>
    </Route>
  </Route>
);
