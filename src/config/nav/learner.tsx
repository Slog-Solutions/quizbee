import {
  LayoutDashboard,
  BookOpen,
  UserPlus,
  History,
  Sliders,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const learnerNavItems: PortalNavItem[] = [
  { label: 'Learning Home', to: '/learn', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'My Classes', to: '/learn/classes', icon: <BookOpen className="w-4 h-4" /> },
  { label: 'Join Class', to: '/learn/join-class', icon: <UserPlus className="w-4 h-4" /> },
  { label: 'History & Grades', to: '/learn/history', icon: <History className="w-4 h-4" /> },
  { label: 'Accessibility & Profile', to: '/learn/profile', icon: <Sliders className="w-4 h-4" /> },
];
