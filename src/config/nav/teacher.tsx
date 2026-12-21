import {
  LayoutDashboard,
  Users,
  FolderKanban,
  GraduationCap,
  ClipboardCheck,
  Sparkles,
  Radio,
  BarChart3,
  CreditCard,
} from 'lucide-react';
import type { PortalNavItem } from '../../layouts/PortalShell';

export const teacherNavItems: PortalNavItem[] = [
  { label: 'Overview', to: '/teacher', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Classes', to: '/teacher/classes', icon: <Users className="w-4 h-4" /> },
  { label: 'Quiz & Content Library', to: '/teacher/library', icon: <FolderKanban className="w-4 h-4" /> },
  { label: 'Courses', to: '/teacher/courses', icon: <GraduationCap className="w-4 h-4" /> },
  { label: 'Assignments', to: '/teacher/assignments', icon: <ClipboardCheck className="w-4 h-4" /> },
  { label: 'AI Studio', to: '/teacher/ai', icon: <Sparkles className="w-4 h-4" /> },
  { label: 'Live Sessions', to: '/teacher/sessions', icon: <Radio className="w-4 h-4" /> },
  { label: 'Reports & Grading', to: '/teacher/reports', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Plans & Limits', to: '/teacher/billing', icon: <CreditCard className="w-4 h-4" /> },
];
