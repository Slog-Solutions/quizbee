import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../common/Logo';
import {
  Briefcase,
  Users,
  ClipboardCheck,
  FileSpreadsheet,
  LogOut,
  Menu,
} from 'lucide-react';

interface ManagerLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const ManagerLayout: React.FC<ManagerLayoutProps> = ({ title, subtitle, children }) => {
  const { currentUser, logout } = useQuizbee();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Team Compliance', path: '/manager', icon: <Users className="w-4 h-4" /> },
    { label: 'Assigned Modules', path: '/manager/assignments', icon: <ClipboardCheck className="w-4 h-4" /> },
    { label: 'Department Audits', path: '/manager/reports', icon: <FileSpreadsheet className="w-4 h-4" /> },
  ];

  const SidebarContent = (onClose?: () => void) => (
    <aside className="w-64 h-screen flex flex-col bg-white border-r border-amber-200/80 shrink-0 select-none">
      <div className="p-4 border-b border-amber-100 flex items-center justify-between">
        <Logo size="sm" />
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-300">
          Manager
        </span>
      </div>

      <div className="px-4 py-3 bg-amber-50/70 border-b border-amber-100 flex items-center gap-2 text-[11px] font-bold text-amber-900">
        <Briefcase className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="truncate">{currentUser?.department || 'Department'} Lead</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-2">
          Team Oversight
        </p>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/manager'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-amber-50 text-amber-900 font-bold border border-amber-300 shadow-2xs'
                  : 'text-[#21151E] hover:bg-[#FFF8F4] hover:text-amber-900'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-amber-100">
        <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-amber-50/50 transition-colors">
          <img
            src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
            alt={currentUser?.name || 'Manager'}
            className="w-9 h-9 rounded-full object-cover border-2 border-amber-300"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#3D172D] truncate">{currentUser?.name || 'Manager'}</p>
            <p className="text-[10px] text-amber-700 font-bold uppercase tracking-wider truncate">
              Dept Manager
            </p>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            title="Sign Out"
            className="p-1.5 rounded-lg text-[#756873] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      <div className="hidden md:block">{SidebarContent()}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64">{SidebarContent(() => setMobileOpen(false))}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-amber-200/80 px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg text-[#3D172D] hover:bg-amber-50 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black text-[#3D172D] leading-tight">{title}</h1>
              <p className="text-xs text-[#756873] hidden sm:block">{subtitle}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200">
            <Briefcase className="w-3.5 h-3.5 text-amber-600" />
            <span>{currentUser?.department || 'Department'} Portal</span>
          </span>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">{children}</div>
      </div>
    </div>
  );
};
