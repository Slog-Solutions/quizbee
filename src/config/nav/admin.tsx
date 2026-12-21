import {
  LayoutDashboard,
  UserCog,
  BarChart3,
  ShieldCheck,
  Settings,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const adminNavItems: PortalNavItem[] = [
  { label: 'Overview & Progress', to: '/admin', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Teachers & Rights', to: '/admin/members', icon: <UserCog className="w-4 h-4" /> },
  { label: 'Progress Analytics', to: '/admin/progress', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Audit Logs', to: '/admin/audit', icon: <ShieldCheck className="w-4 h-4" /> },
  { label: 'Campus Settings', to: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
];
