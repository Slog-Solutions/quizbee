import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../common/Logo';
import {
  LayoutDashboard,
  Sparkles,
  FolderKanban,
  GraduationCap,
  Users2,
  Radio,
  BarChart3,
  Bot,
  UserCog,
  Workflow,
  Settings,
  CreditCard,
  PlusCircle,
  LogOut,
  ExternalLink,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';

interface SidebarProps {
  onCloseMobile?: () => void;
  openCreateModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile, openCreateModal }) => {
  const { currentUser, logout } = useQuizbee();
  const navigate = useNavigate();

  const navItems = [
    { label: 'Overview', path: '/app', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      label: 'AI Studio',
      path: '/app/ai-studio',
      icon: <Sparkles className="w-4 h-4 text-[#FF319F]" />,
      badge: 'GenAI',
    },
    { label: 'Content Library', path: '/app/library', icon: <FolderKanban className="w-4 h-4" /> },
    { label: 'Course Pathways', path: '/app/courses', icon: <GraduationCap className="w-4 h-4" /> },
    { label: 'Groups & Cohorts', path: '/app/groups', icon: <Users2 className="w-4 h-4" /> },
    { label: 'Sessions & Delivery', path: '/app/sessions', icon: <Radio className="w-4 h-4" /> },
    { label: 'Reports & Analytics', path: '/app/reports', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'AI Roleplay', path: '/app/roleplay', icon: <Bot className="w-4 h-4 text-purple-600" /> },
  ];

  const adminItems = [
    { label: 'Admin Console', path: '/admin', icon: <ShieldCheck className="w-4 h-4 text-rose-600" />, badge: 'RBAC' },
    { label: 'Manage Members', path: '/app/manage-members', icon: <UserCog className="w-4 h-4" /> },
    { label: 'Integrations (LMS/SSO)', path: '/app/integrations', icon: <Workflow className="w-4 h-4" /> },
    { label: 'Organization Settings', path: '/app/settings', icon: <Settings className="w-4 h-4" /> },
    { label: 'Subscription & Billing', path: '/app/billing', icon: <CreditCard className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-64 h-screen flex flex-col bg-white border-r border-[#E8DDE4] shrink-0 select-none">
      {/* Top Header */}
      <div className="p-4 border-b border-[#F5EFF2]">
        <div className="flex items-center justify-between">
          <Logo size="sm" />
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="p-3">
        <button
          onClick={() => {
            if (openCreateModal) openCreateModal();
            else navigate('/app/create');
            if (onCloseMobile) onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-xs text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm shadow-[#FF319F]/20 hover:scale-[1.02] transition-all cursor-pointer"
        >
          <PlusCircle className="w-4 h-4 text-[#3D172D]" />
          <span>Create New Content</span>
        </button>
      </div>

      {/* Scrollable Nav Items */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6">
        {/* Core Workspace */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-1">
            Learning & Delivery
          </p>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/app'}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#FFF8F4] text-[#FF319F] font-bold border border-[#FF319F]/30'
                    : 'text-[#21151E] hover:bg-[#F5EFF2] hover:text-[#3D172D]'
                }`
              }
            >
              <div className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#FF319F]/15 text-[#FF319F]">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </div>

        {/* Administration Section - RBAC Guarded for Admin */}
        {currentUser.role === 'admin' && (
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-rose-700 mb-1 flex items-center justify-between">
              <span>Administration (Admin Only)</span>
              <ShieldCheck className="w-3 h-3 text-rose-600" />
            </p>
            {adminItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-rose-50 text-rose-700 font-bold border border-rose-300'
                      : 'text-[#21151E] hover:bg-[#F5EFF2] hover:text-[#3D172D]'
                  }`
                }
              >
                <div className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        )}

        {/* Manager Portal Shortcut for Managers/Admins */}
        {(currentUser.role === 'manager' || currentUser.role === 'admin') && (
          <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-amber-600" />
                <span>Manager Portal</span>
              </p>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-200 text-amber-800">
                Team
              </span>
            </div>
            <p className="text-[11px] text-[#756873]">
              Review department compliance rosters and export team audits.
            </p>
            <Link
              to="/manager"
              onClick={onCloseMobile}
              className="inline-flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-900 bg-white border border-amber-300 hover:border-amber-500 transition-colors"
            >
              <span>Open Team Dashboard</span>
              <ExternalLink className="w-3 h-3 text-amber-600" />
            </Link>
          </div>
        )}

        {/* Learner Experience Shortcut */}
        <div className="p-3 rounded-2xl bg-[#F5EFF2] border border-[#E8DDE4] space-y-2">
          <p className="text-[11px] font-bold text-[#3D172D]">Learner Experience</p>
          <p className="text-[11px] text-[#756873]">
            Test the learner dashboard or join an active activity as an employee.
          </p>
          <div className="flex flex-col gap-1.5">
            <Link
              to="/learn"
              onClick={onCloseMobile}
              className="inline-flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:border-[#FF319F] transition-colors"
            >
              <span>Employee Portal</span>
              <ExternalLink className="w-3 h-3 text-[#756873]" />
            </Link>
            <Link
              to="/join"
              onClick={onCloseMobile}
              className="inline-flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:border-[#FF319F] transition-colors"
            >
              <span>Join via Code</span>
              <ExternalLink className="w-3 h-3 text-[#756873]" />
            </Link>
          </div>
        </div>
      </div>

      {/* User Footer Card */}
      <div className="p-3 border-t border-[#F5EFF2]">
        <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#F5EFF2] transition-colors">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-9 h-9 rounded-full object-cover border-2 border-[#FFC48A]"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#3D172D] truncate">{currentUser.name}</p>
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full border ${
                  currentUser.role === 'admin'
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : currentUser.role === 'trainer'
                    ? 'bg-purple-100 text-purple-800 border-purple-300'
                    : currentUser.role === 'manager'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-blue-100 text-blue-800 border-blue-300'
                }`}
              >
                {currentUser.role}
              </span>
              <span className="text-[10px] text-[#756873] truncate">{currentUser.organizationName}</span>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            title="Sign out / Terminate session"
            className="p-1.5 rounded-lg text-[#756873] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

