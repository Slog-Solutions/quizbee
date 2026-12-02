import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { UserRole } from '../../types';
import { Logo } from '../../components/common/Logo';
import {
  ShieldAlert,
  Lock,
  ArrowRight,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';

interface AccessDeniedPageProps {
  requiredRoles: UserRole[];
  currentRole?: UserRole;
}

export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({
  requiredRoles,
  currentRole: propRole,
}) => {
  const { currentUser, logout } = useQuizbee();
  const navigate = useNavigate();
  const location = useLocation();

  const currentRole = propRole || currentUser?.role || 'learner';

  const getPortalDestination = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return '/admin';
      case 'trainer':
        return '/trainer';
      case 'manager':
        return '/manager';
      case 'learner':
        return '/learn';
      default:
        return '/learn';
    }
  };

  const myPortal = getPortalDestination(currentRole);

  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'trainer':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'manager':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'learner':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Header */}
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-rose-600 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Main Security Barrier Content */}
      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-rose-200 shadow-2xl p-6 sm:p-8 space-y-6">
          {/* Header Icon */}
          <div className="flex items-center gap-4 border-b border-rose-100 pb-5">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0 shadow-inner">
              <ShieldAlert className="w-8 h-8 text-rose-600" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-300 mb-1">
                <Lock className="w-3 h-3" />
                <span>Security Barrier • 403 Forbidden</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#3D172D]">
                Access Denied: Role Unauthorized
              </h1>
            </div>
          </div>

          {/* Description */}
          <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
            Strict Role-Based Access Control (RBAC) is enforced. Your authenticated account does not
            have sufficient clearance to view or modify this area.
          </p>

          {/* RBAC Diagnostic Matrix */}
          <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#E8DDE4]">
              <span className="font-bold text-[#756873]">Attempted Route:</span>
              <span className="font-mono text-[#3D172D] font-bold bg-white px-2 py-0.5 rounded border border-[#E8DDE4]">
                {location.pathname}
              </span>
            </div>

            <div className="flex items-center justify-between pb-2 border-b border-[#E8DDE4]">
              <span className="font-bold text-[#756873]">Your Active Role:</span>
              <span
                className={`font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getRoleBadgeStyle(
                  currentRole
                )}`}
              >
                {currentRole}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-bold text-[#756873]">Required Clearance:</span>
              <div className="flex flex-wrap gap-1.5 justify-end">
                {requiredRoles.map((role) => (
                  <span
                    key={role}
                    className={`font-black uppercase tracking-wider px-2 py-0.5 rounded-full border text-[11px] ${getRoleBadgeStyle(
                      role
                    )}`}
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-2">
            <button
              onClick={() => navigate(myPortal)}
              className="w-full py-3 px-4 rounded-xl font-black text-xs sm:text-sm text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Return to My Authorized Portal ({currentRole.toUpperCase()})</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#FFF8F4] hover:border-[#FF319F] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#FF319F]" />
              <span>Sign In with an Account Having Required Clearance</span>
            </button>
          </div>

          <div className="text-[11px] text-[#756873] text-center pt-2">
            Need elevated permissions? Contact your organization administrator at{' '}
            <span className="font-bold text-[#3D172D]">admin@quizbee.com</span>.
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-[11px] text-[#756873] py-2">
        Quizbee Zero-Trust RBAC Architecture • Certified SOC 2 Type II
      </footer>
    </div>
  );
};

