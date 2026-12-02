import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../common/Logo';
import {
  ShieldCheck,
  UserCog,
  Workflow,
  Settings,
  CreditCard,
  LogOut,
  Menu,
  Lock,
} from 'lucide-react';

interface AdminLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ title, subtitle, children }) => {
  const { currentUser, logout } = useQuizbee();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'RBAC & Audit Logs', path: '/admin', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Members & Roles', path: '/admin/members', icon: <UserCog className="w-4 h-4" /> },
    { label: 'SSO & Integrations', path: '/admin/integrations', icon: <Workflow className="w-4 h-4" /> },
    { label: 'Security & Settings', path: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
    { label: 'Billing & Quotas', path: '/admin/billing', icon: <CreditCard className="w-4 h-4" /> },
  ];

  const SidebarContent = (onClose?: () => void) => (
    <aside className="w-64 h-screen flex flex-col bg-white border-r border-rose-200/70 shrink-0 select-none">
      <div className="p-4 border-b border-rose-100 flex items-center justify-between">
        <Logo size="sm" />
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-800 border border-rose-300">
          Admin
        </span>
      </div>

      <div className="px-4 py-3 bg-rose-50/60 border-b border-rose-100 flex items-center gap-2 text-[11px] font-bold text-rose-800">
        <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        <span>Organization Governance</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-2">
          Security & Administration
        </p>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/admin'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-rose-50 text-rose-700 font-bold border border-rose-200 shadow-2xs'
                  : 'text-[#21151E] hover:bg-[#FFF8F4] hover:text-rose-700'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-rose-100">
        <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-rose-50/50 transition-colors">
          <img
            src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
            alt={currentUser?.name || 'Admin'}
            className="w-9 h-9 rounded-full object-cover border-2 border-rose-300"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#3D172D] truncate">{currentUser?.name || 'Admin'}</p>
            <p className="text-[10px] text-rose-700 font-bold uppercase tracking-wider truncate">
              Super Admin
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
        <header className="h-16 bg-white border-b border-rose-200/70 px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg text-[#3D172D] hover:bg-rose-50 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black text-[#3D172D] leading-tight">{title}</h1>
              <p className="text-xs text-[#756873] hidden sm:block">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase bg-rose-50 text-rose-700 border border-rose-200">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
              <span>Admin Clearance</span>
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">{children}</div>
      </div>
    </div>
  );
};
