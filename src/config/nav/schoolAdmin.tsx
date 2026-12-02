import {
  LayoutDashboard,
  GraduationCap,
  Users,
  BookOpen,
  Library,
  FileCheck,
  BarChart3,
  Sparkles,
  Accessibility,
  Plug,
  Settings,
  Key,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const schoolAdminNavItems: PortalNavItem[] = [
  { label: 'School Overview', to: '/school-admin', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Teachers', to: '/school-admin/teachers', icon: <GraduationCap className="w-4 h-4" /> },
  { label: 'Students', to: '/school-admin/students', icon: <Users className="w-4 h-4" /> },
  { label: 'Classes', to: '/school-admin/classes', icon: <BookOpen className="w-4 h-4" /> },
  { label: 'School Library', to: '/school-admin/library', icon: <Library className="w-4 h-4" /> },
  { label: 'Common Assessments', to: '/school-admin/common-assessments', icon: <FileCheck className="w-4 h-4" /> },
  { label: 'Reports', to: '/school-admin/reports', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Insights', to: '/school-admin/insights', icon: <Sparkles className="w-4 h-4" /> },
  { label: 'Accommodations', to: '/school-admin/accommodations', icon: <Accessibility className="w-4 h-4" /> },
  { label: 'Integrations', to: '/school-admin/integrations', icon: <Plug className="w-4 h-4" /> },
  { label: 'Settings', to: '/school-admin/settings', icon: <Settings className="w-4 h-4" /> },
  { label: 'Licenses', to: '/school-admin/licenses', icon: <Key className="w-4 h-4" /> },
];
