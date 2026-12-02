import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL, ROLE_BADGE } from '../../shared/roles';

export interface PortalNavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  end?: boolean;
}

interface PortalShellProps {
  portalTitle?: string;
  navItems?: PortalNavItem[];
  bare?: boolean;
  children?: React.ReactNode;
}

export const PortalShell: React.FC<PortalShellProps> = ({
  portalTitle = 'Quizbee Workspace',
  navItems,
  bare = false,
  children,
}) => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (bare || !navItems || navItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#FFF8F4] text-[#21151E]">
        {children || <Outlet />}
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E8DDE4] w-64 shrink-0">
      <div className="h-16 px-5 border-b border-[#F5EFF2] flex items-center justify-between">
        <Logo size="sm" />
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-[#756873] hover:bg-[#F5EFF2]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-3 border-b border-[#F5EFF2]">
        <p className="text-[11px] font-black uppercase tracking-wider text-[#756873]">{portalTitle}</p>
        {currentUser?.role && (
          <span
            className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
              ROLE_BADGE[currentUser.role] || 'bg-slate-100 text-slate-800 border-slate-200'
            }`}
          >
            {ROLE_LABEL[currentUser.role] || currentUser.role}
          </span>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-[#3D172D] text-white shadow-sm'
                  : 'text-[#756873] hover:bg-[#F5EFF2] hover:text-[#3D172D]'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-[#F5EFF2] space-y-2">
        {currentUser && (
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-8 h-8 rounded-full object-cover border border-[#E8DDE4]"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#3D172D] truncate">{currentUser.name}</p>
              <p className="text-[10px] text-[#756873] truncate">{currentUser.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      <div className="hidden md:flex">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="md:hidden h-14 px-4 bg-white border-b border-[#E8DDE4] flex items-center justify-between">
          <Logo size="sm" />
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl border border-[#E8DDE4] text-[#3D172D]"
            aria-label="Open navigation"
          >
            <Menu className="w-4 h-4" />
          </button>
        </header>
        <main className="flex-1 overflow-y-auto">{children || <Outlet />}</main>
      </div>
    </div>
  );
};
