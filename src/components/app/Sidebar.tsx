import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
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
  PlusCircle,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface SidebarProps {
  onCloseMobile?: () => void;
  openCreateModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile, openCreateModal }) => {
  const { currentUser, logout } = useQuizbee();
  const navigate = useNavigate();

  const navItems = [
    { label: 'Overview', path: '/trainer', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      label: 'AI Studio',
      path: '/trainer/ai-studio',
      icon: <Sparkles className="w-4 h-4 text-[#FF319F]" />,
      badge: 'GenAI',
    },
    { label: 'Content Library', path: '/trainer/library', icon: <FolderKanban className="w-4 h-4" /> },
    { label: 'Course Pathways', path: '/trainer/courses', icon: <GraduationCap className="w-4 h-4" /> },
    { label: 'Groups & Cohorts', path: '/trainer/groups', icon: <Users2 className="w-4 h-4" /> },
    { label: 'Sessions & Delivery', path: '/trainer/sessions', icon: <Radio className="w-4 h-4" /> },
    { label: 'Reports & Analytics', path: '/trainer/reports', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'AI Roleplay', path: '/trainer/roleplay', icon: <Bot className="w-4 h-4 text-purple-600" /> },
  ];

  return (
    <aside className="w-64 h-screen flex flex-col bg-white border-r border-[#E8DDE4] shrink-0 select-none">
      {/* Top Header */}
      <div className="p-4 border-b border-[#F5EFF2] flex items-center justify-between">
        <Logo size="sm" />
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-50 text-purple-700 border border-purple-200">
          Trainer
        </span>
      </div>

      {/* Primary Action Button */}
      <div className="p-3">
        <button
          onClick={() => {
            if (openCreateModal) openCreateModal();
            else navigate('/trainer/library');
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
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-1">
            Authoring & Delivery
          </p>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/trainer'}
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
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-[#FF319F]/15 text-[#FF319F]">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </div>

        {/* Admin Console Return Link (Visible ONLY to Admins viewing Trainer Studio) */}
        {currentUser?.role === 'admin' && (
          <div className="pt-2 border-t border-[#F5EFF2]">
            <NavLink
              to="/admin"
              onClick={onCloseMobile}
              className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50/70 border border-rose-200 hover:bg-rose-100 transition-all"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-rose-600" />
                <span>Admin Console</span>
              </div>
              <span className="text-[9px] font-black uppercase">RBAC</span>
            </NavLink>
          </div>
        )}
      </div>

      {/* User Footer Card */}
      <div className="p-3 border-t border-[#F5EFF2]">
        <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#F5EFF2] transition-colors">
          <img
            src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
            alt={currentUser?.name || 'User'}
            className="w-9 h-9 rounded-full object-cover border-2 border-[#FFC48A]"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#3D172D] truncate">{currentUser?.name || 'Workspace User'}</p>
            <p className="text-[10px] text-[#756873] truncate capitalize">
              {currentUser?.role || 'member'} • {currentUser?.organizationName || 'Quizbee'}
            </p>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            title="Sign out"
            className="p-1.5 rounded-lg text-[#756873] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
