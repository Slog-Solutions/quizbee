import {
  LayoutDashboard,
  ClipboardList,
  BookOpen,
  UserPlus,
  History,
  Smile,
  UserCircle,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const studentNavItems: PortalNavItem[] = [
  { label: 'Student Home', to: '/student', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Assignments', to: '/student/assignments', icon: <ClipboardList className="w-4 h-4" /> },
  { label: 'My Classes', to: '/student/classes', icon: <BookOpen className="w-4 h-4" /> },
  { label: 'Join Class', to: '/student/join-class', icon: <UserPlus className="w-4 h-4" /> },
  { label: 'History', to: '/student/history', icon: <History className="w-4 h-4" /> },
  { label: 'Avatar & Coins', to: '/student/avatar', icon: <Smile className="w-4 h-4" /> },
  { label: 'Profile', to: '/student/profile', icon: <UserCircle className="w-4 h-4" /> },
];
