import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const DistrictAdminPortalPage = lazyNamed(
  () => import('../pages/education/DistrictAdminPortalPage'),
  'DistrictAdminPortalPage'
);

export const districtAdminRoutes = (
  <Route element={<RequireAuth />}>
    <Route element={<RequireRole allowedRoles={['district_admin']} />}>
      <Route element={<PortalShell bare />}>
        <Route path="/district-admin" element={<DistrictAdminPortalPage section="overview" />} />
        <Route path="/district-admin/schools" element={<DistrictAdminPortalPage section="schools" />} />
        <Route
          path="/district-admin/schools/:id"
          element={<DistrictAdminPortalPage section="school-detail" />}
        />
        <Route path="/district-admin/users" element={<DistrictAdminPortalPage section="users" />} />
        <Route path="/district-admin/library" element={<DistrictAdminPortalPage section="library" />} />
        <Route
          path="/district-admin/common-assessments"
          element={<DistrictAdminPortalPage section="common-assessments" />}
        />
        <Route path="/district-admin/reports" element={<DistrictAdminPortalPage section="reports" />} />
        <Route
          path="/district-admin/reports/growth"
          element={<DistrictAdminPortalPage section="reports-growth" />}
        />
        <Route path="/district-admin/insights" element={<DistrictAdminPortalPage section="insights" />} />
        <Route
          path="/district-admin/integrations"
          element={<DistrictAdminPortalPage section="integrations" />}
        />
        <Route path="/district-admin/settings" element={<DistrictAdminPortalPage section="settings" />} />
        <Route path="/district-admin/licenses" element={<DistrictAdminPortalPage section="licenses" />} />
        <Route path="/district-admin/audit" element={<DistrictAdminPortalPage section="audit" />} />
      </Route>
    </Route>
  </Route>
);
