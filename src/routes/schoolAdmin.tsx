import { Route } from 'react-router-dom';
import { RequireAuth } from '../components/auth/ProtectedRoute';
import { RequireRole } from '../components/auth/RoleGuard';
import { PortalShell } from '../layouts/PortalShell';
import { lazyNamed } from './lazyNamed';

const SchoolAdminPortalPage = lazyNamed(
  () => import('../pages/education/SchoolAdminPortalPage'),
  'SchoolAdminPortalPage'
);

export const schoolAdminRoutes = (
  <Route element={<RequireAuth />}>
    <Route element={<RequireRole allowedRoles={['school_admin', 'district_admin']} />}>
      <Route element={<PortalShell bare />}>
        <Route path="/school-admin" element={<SchoolAdminPortalPage section="overview" />} />
        <Route path="/school-admin/teachers" element={<SchoolAdminPortalPage section="teachers" />} />
        <Route
          path="/school-admin/teachers/:id"
          element={<SchoolAdminPortalPage section="teacher-detail" />}
        />
        <Route path="/school-admin/students" element={<SchoolAdminPortalPage section="students" />} />
        <Route path="/school-admin/classes" element={<SchoolAdminPortalPage section="classes" />} />
        <Route path="/school-admin/library" element={<SchoolAdminPortalPage section="library" />} />
        <Route
          path="/school-admin/common-assessments"
          element={<SchoolAdminPortalPage section="common-assessments" />}
        />
        <Route
          path="/school-admin/common-assessments/:id"
          element={<SchoolAdminPortalPage section="common-assessment-detail" />}
        />
        <Route path="/school-admin/reports" element={<SchoolAdminPortalPage section="reports" />} />
        <Route
          path="/school-admin/reports/standards"
          element={<SchoolAdminPortalPage section="reports-standards" />}
        />
        <Route
          path="/school-admin/reports/growth"
          element={<SchoolAdminPortalPage section="reports-growth" />}
        />
        <Route path="/school-admin/insights" element={<SchoolAdminPortalPage section="insights" />} />
        <Route
          path="/school-admin/accommodations"
          element={<SchoolAdminPortalPage section="accommodations" />}
        />
        <Route
          path="/school-admin/integrations"
          element={<SchoolAdminPortalPage section="integrations" />}
        />
        <Route path="/school-admin/settings" element={<SchoolAdminPortalPage section="settings" />} />
        <Route path="/school-admin/licenses" element={<SchoolAdminPortalPage section="licenses" />} />
      </Route>
    </Route>
  </Route>
);
