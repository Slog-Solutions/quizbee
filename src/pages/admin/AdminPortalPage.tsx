import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { UserRole } from '../../types';
import { Logo } from '../../components/common/Logo';
import {
  ShieldCheck,
  Users,
  Settings,
  CreditCard,
  Workflow,
  Lock,
  ArrowRight,
  LogOut,
  Sparkles,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  UserCog,
  Eye,
  KeyRound,
} from 'lucide-react';

export const AdminPortalPage: React.FC = () => {
  const { currentUser, switchRole, allUsers, updateUserRole, addToast, logout } = useQuizbee();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'users' | 'security' | 'licenses'>('users');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [auditEvents, setAuditEvents] = useState([
    {
      id: 'aud_1',
      event: 'RBAC Policy Active',
      details: 'Zero-Trust Role-Based Access Control enforcement active across all API & Socket routes.',
      timestamp: 'Just now',
      status: 'success',
      ip: '127.0.0.1',
    },
  ]);

  useEffect(() => {
    apiRequest<Array<{ id: string; event: string; details: string; timestamp: string; status: string; ip: string }>>('/api/audit')
      .then(({ ok, data }) => {
        if (ok && Array.isArray(data) && data.length > 0) {
          setAuditEvents(data);
        }
      })
      .catch(() => {});
  }, [activeTab]);

  const filteredUsers = allUsers.filter((u) => {
    if (filterRole === 'all') return true;
    return u.role === filterRole;
  });

  const handleRoleChange = (userId: string, userName: string, newRole: UserRole) => {
    updateUserRole(userId, newRole);
    addToast({
      type: 'success',
      title: 'Role Updated via RBAC',
      message: `${userName} is now assigned as [${newRole.toUpperCase()}].`,
    });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col">
      {/* Top Admin Navigation Header */}
      <header className="bg-white border-b border-[#E8DDE4] sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo size="sm" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
              <span>Admin Console • RBAC Active</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Switcher for Admins to view other portals */}
            <div className="hidden md:flex items-center gap-1.5 bg-[#FFF8F4] p-1 rounded-xl border border-[#E8DDE4] text-xs">
              <span className="text-[10px] font-bold text-[#756873] px-2">Portals:</span>
              <Link
                to="/trainer"
                className="px-2.5 py-1 rounded-lg font-bold text-[#3D172D] hover:bg-white hover:shadow-xs transition-all"
              >
                Trainer Studio
              </Link>
              <Link
                to="/manager"
                className="px-2.5 py-1 rounded-lg font-bold text-[#3D172D] hover:bg-white hover:shadow-xs transition-all"
              >
                Manager Portal
              </Link>
              <Link
                to="/learn"
                className="px-2.5 py-1 rounded-lg font-bold text-[#3D172D] hover:bg-white hover:shadow-xs transition-all"
              >
                Learner View
              </Link>
            </div>

            <div className="flex items-center gap-2 border-l border-[#E8DDE4] pl-3">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full border border-rose-300 object-cover"
              />
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-[#3D172D] leading-none">{currentUser.name}</p>
                <p className="text-[10px] text-rose-600 font-bold uppercase tracking-wider">Super Admin</p>
              </div>
            </div>

            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="p-2 rounded-xl text-[#756873] hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#3D172D] to-[#5C2344] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-[#FFC48A] border border-white/10 backdrop-blur-xs">
              <Lock className="w-3.5 h-3.5" />
              <span>Role-Based Access Control & Identity Governance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Enterprise Administration & RBAC Portal
            </h1>
            <p className="text-xs sm:text-sm text-[#E8DDE4] max-w-2xl">
              Control organization permissions, elevate or restrict user roles, enforce compliance
              standards, and audit platform security events.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/members"
              className="px-4 py-2.5 rounded-xl bg-white text-[#3D172D] font-bold text-xs hover:bg-[#FFF8F4] transition-all flex items-center gap-1.5 shadow-sm"
            >
              <Users className="w-3.5 h-3.5 text-[#FF319F]" />
              <span>Manage Members</span>
            </Link>
            <Link
              to="/admin/billing"
              className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-all flex items-center gap-1.5 border border-white/20"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#FFC48A]" />
              <span>Billing & Plan</span>
            </Link>
            <Link
              to="/admin/integrations"
              className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-all flex items-center gap-1.5 border border-white/20"
            >
              <Workflow className="w-3.5 h-3.5 text-[#FFC48A]" />
              <span>SSO & LMS</span>
            </Link>
          </div>
        </div>

        {/* Quick Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">License Utilization</span>
              <Users className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">48 / 50</p>
            <p className="text-[11px] text-emerald-600 font-semibold">96% Enterprise Tier Seats Assigned</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">RBAC Roles Active</span>
              <UserCog className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">4 Roles</p>
            <p className="text-[11px] text-[#756873]">Admin, Trainer, Manager, Learner</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">SOC 2 Compliance</span>
              <ShieldCheck className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">95.2%</p>
            <p className="text-[11px] text-rose-600 font-semibold">85% Passing Target Met</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">SSO / SCIM Status</span>
              <Workflow className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">Active</p>
            <p className="text-[11px] text-blue-600 font-semibold">Okta SAML 2.0 Connected</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 border-b border-[#E8DDE4] pb-2">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'users'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'text-[#756873] hover:text-[#3D172D] hover:bg-white'
            }`}
          >
            Role Assignment & Permissions ({allUsers.length})
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'security'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'text-[#756873] hover:text-[#3D172D] hover:bg-white'
            }`}
          >
            Security & Audit Trail
          </button>
        </div>

        {/* TAB 1: User Role Assignment Matrix */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-[#3D172D]">Organization Users & RBAC Matrix</h2>
                <p className="text-xs text-[#756873]">
                  Assign role permissions. Changing a role immediately alters route guards and portal
                  access.
                </p>
              </div>

              {/* Role filter chips */}
              <div className="flex items-center gap-1.5 bg-[#FFF8F4] p-1 rounded-xl border border-[#E8DDE4] text-xs">
                {['all', 'admin', 'trainer', 'manager', 'learner'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setFilterRole(r)}
                    className={`px-2.5 py-1 rounded-lg font-bold capitalize transition-all cursor-pointer ${
                      filterRole === r
                        ? 'bg-white text-[#3D172D] shadow-xs border border-[#E8DDE4]'
                        : 'text-[#756873] hover:text-[#3D172D]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* User List Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DDE4] text-[#756873] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">User & Title</th>
                    <th className="py-3 px-3">Corporate Email</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Active Role</th>
                    <th className="py-3 px-3">Assigned Portal</th>
                    <th className="py-3 px-3 text-right">Change Role (RBAC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EFF2]">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[#FFF8F4]/50 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-8 h-8 rounded-full object-cover border border-[#E8DDE4]"
                          />
                          <div>
                            <p className="font-bold text-[#3D172D]">{user.name}</p>
                            <p className="text-[10px] text-[#756873]">{user.jobTitle || 'Team Member'}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 font-mono text-[#756873]">{user.email}</td>

                      <td className="py-3.5 px-3 text-[#756873]">{user.department || 'Operations'}</td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`font-black uppercase tracking-wider px-2 py-0.5 rounded-full border text-[10px] ${
                            user.role === 'admin'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : user.role === 'trainer'
                              ? 'bg-purple-100 text-purple-800 border-purple-300'
                              : user.role === 'manager'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-blue-100 text-blue-800 border-blue-300'
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-mono text-[11px] text-[#756873]">
                        {user.role === 'admin'
                          ? '/admin'
                          : user.role === 'trainer'
                          ? '/app'
                          : user.role === 'manager'
                          ? '/manager'
                          : '/learn'}
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <select
                          value={user.role}
                          onChange={(e) =>
                            handleRoleChange(user.id, user.name, e.target.value as UserRole)
                          }
                          className="px-2.5 py-1 rounded-lg border border-[#E8DDE4] bg-white font-bold text-xs text-[#3D172D] focus:outline-hidden focus:border-[#FF319F] cursor-pointer"
                        >
                          <option value="admin">Admin (Full Control)</option>
                          <option value="trainer">Trainer (AI & Creator)</option>
                          <option value="manager">Manager (Team Oversight)</option>
                          <option value="learner">Learner (Participant)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Security & Audit Trail */}
        {activeTab === 'security' && (
          <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs p-6 space-y-5">
            <div>
              <h2 className="text-lg font-black text-[#3D172D]">Security & RBAC Access Audit Log</h2>
              <p className="text-xs text-[#756873]">
                Immutable cryptographic activity logs recording permission checks, elevations, and
                session access.
              </p>
            </div>

            <div className="space-y-3">
              {auditEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        evt.status === 'success'
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          : 'bg-amber-50 text-amber-600 border-amber-200'
                      }`}
                    >
                      {evt.status === 'success' ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <AlertCircle className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-[#3D172D]">{evt.event}</p>
                      <p className="text-xs text-[#756873]">{evt.details}</p>
                      <p className="text-[10px] font-mono text-[#756873] pt-0.5">Origin: {evt.ip}</p>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-[#756873] sm:text-right shrink-0">
                    {evt.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

