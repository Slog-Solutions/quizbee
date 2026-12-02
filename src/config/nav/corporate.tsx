import {
  LayoutDashboard,
  Users,
  Plug,
  Settings,
  CreditCard,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const corporateAdminNavItems: PortalNavItem[] = [
  { label: 'Admin Console', to: '/admin', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Members & RBAC', to: '/admin/members', icon: <Users className="w-4 h-4" /> },
  { label: 'Integrations', to: '/admin/integrations', icon: <Plug className="w-4 h-4" /> },
  { label: 'Settings', to: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
  { label: 'Billing', to: '/admin/billing', icon: <CreditCard className="w-4 h-4" /> },
];
