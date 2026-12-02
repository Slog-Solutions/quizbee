import {
  LayoutDashboard,
  Compass,
  FolderKanban,
  PlusCircle,
  Sparkles,
  Users,
  Radio,
  BarChart3,
  Accessibility,
  Settings,
  Crown,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const teacherNavItems: PortalNavItem[] = [
  { label: 'Home', to: '/teacher', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Explore Library', to: '/teacher/explore', icon: <Compass className="w-4 h-4" /> },
  { label: 'My Library', to: '/teacher/library', icon: <FolderKanban className="w-4 h-4" /> },
  { label: 'Create Activity', to: '/teacher/create', icon: <PlusCircle className="w-4 h-4" /> },
  { label: 'Quizbee AI', to: '/teacher/ai', icon: <Sparkles className="w-4 h-4" /> },
  { label: 'Classes', to: '/teacher/classes', icon: <Users className="w-4 h-4" /> },
  { label: 'Live Sessions', to: '/teacher/sessions', icon: <Radio className="w-4 h-4" /> },
  { label: 'Reports', to: '/teacher/reports', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Accommodations', to: '/teacher/accommodations', icon: <Accessibility className="w-4 h-4" /> },
  { label: 'Settings', to: '/teacher/settings', icon: <Settings className="w-4 h-4" /> },
  { label: 'Quizbee Pro', to: '/teacher/upgrade', icon: <Crown className="w-4 h-4" /> },
];
