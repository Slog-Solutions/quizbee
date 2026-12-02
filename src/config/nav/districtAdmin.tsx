import {
  LayoutDashboard,
  Building2,
  Users,
  Library,
  FileCheck,
  BarChart3,
  Sparkles,
  Plug,
  Settings,
  Key,
  ShieldCheck,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const districtAdminNavItems: PortalNavItem[] = [
  { label: 'District Overview', to: '/district-admin', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Schools', to: '/district-admin/schools', icon: <Building2 className="w-4 h-4" /> },
  { label: 'District Users', to: '/district-admin/users', icon: <Users className="w-4 h-4" /> },
  { label: 'District Library', to: '/district-admin/library', icon: <Library className="w-4 h-4" /> },
  { label: 'Common Assessments', to: '/district-admin/common-assessments', icon: <FileCheck className="w-4 h-4" /> },
  { label: 'Reports', to: '/district-admin/reports', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Insights', to: '/district-admin/insights', icon: <Sparkles className="w-4 h-4" /> },
  { label: 'Integrations', to: '/district-admin/integrations', icon: <Plug className="w-4 h-4" /> },
  { label: 'Settings', to: '/district-admin/settings', icon: <Settings className="w-4 h-4" /> },
  { label: 'Licenses', to: '/district-admin/licenses', icon: <Key className="w-4 h-4" /> },
  { label: 'Audit Log', to: '/district-admin/audit', icon: <ShieldCheck className="w-4 h-4" /> },
];
