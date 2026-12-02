import React, { useState, useEffect } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { UserRole } from '../../types';
import {
  UserCog,
  Mail,
  ShieldCheck,
  Search,
  UserPlus,
  CheckCircle,
  MoreVertical,
  X,
} from 'lucide-react';

export const ManageMembersPage: React.FC = () => {
  const { currentUser, addToast } = useQuizbee();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  const [members, setMembers] = useState<Array<{ id: string; name: string; email: string; role: string; department: string; status: string }>>([]);

  useEffect(() => {
    apiRequest<Array<{ id: string; name: string; email: string; role: string; department?: string; status?: string }>>('/api/auth/users')
      .then(({ ok, data }) => {
        if (ok && Array.isArray(data)) {
          setMembers(
            data.map((u) => ({
              id: u.id,
              name: u.name,
              email: u.email,
              role: u.role,
              department: u.department || 'Operations',
              status: u.status || 'Active',
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('learner');
  const [inviteDept, setInviteDept] = useState('Product Engineering');

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    const { ok, data } = await apiRequest<{
      success?: boolean;
      error?: string;
      user?: { id: string; name: string; email: string; role: string; department: string; status: string };
    }>('/api/auth/invite', {
      method: 'POST',
      body: JSON.stringify({
        email: inviteEmail.trim(),
        role: inviteRole,
        department: inviteDept,
      }),
    });

    if (ok && data?.user) {
      setMembers((prev) => [data.user!, ...prev]);
      addToast({
        type: 'success',
        title: 'Invitation Sent',
        message: `Invited ${inviteEmail} as ${inviteRole.toUpperCase()}`,
      });
    } else {
      addToast({
        type: 'error',
        title: 'Invite Failed',
        message: data?.error || 'Could not invite member.',
      });
    }

    setInviteEmail('');
    setInviteModalOpen(false);
  };

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      {/* Workspace Sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title="Organization Member Management"
          subtitle="Assign trainer privileges, invite employees, and monitor security access roles."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Header Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, email, or department..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F] shadow-xs"
                />
              </div>

              <button
                onClick={() => setInviteModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm hover:scale-105 transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-[#3D172D]" />
                <span>Invite New Teammate</span>
              </button>
            </div>

            {/* Member Table */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F5EFF2] border-b border-[#E8DDE4] text-[#756873] uppercase font-bold text-[10px] tracking-wider">
                      <th className="p-4">User</th>
                      <th className="p-4">Corporate Role</th>
                      <th className="p-4">Department</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5EFF2]">
                    {filtered.map((m) => (
                      <tr key={m.id} className="hover:bg-[#FFF8F4] transition-colors">
                        <td className="p-4 font-bold text-[#3D172D]">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#3D172D] text-white font-extrabold flex items-center justify-center text-xs">
                              {m.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-extrabold">{m.name}</p>
                              <span className="font-mono text-[#756873] text-[11px] font-normal">{m.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            m.role === 'admin'
                              ? 'bg-[#FF319F]/20 text-[#FF319F]'
                              : m.role === 'trainer'
                              ? 'bg-emerald-100 text-emerald-800'
                              : m.role === 'manager'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {m.role}
                          </span>
                        </td>
                        <td className="p-4 font-semibold text-[#21151E]">{m.department}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            m.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {m.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button className="p-1 text-[#756873] hover:text-[#3D172D] rounded">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Invite Member Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E8DDE4] animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#F5EFF2] pb-3">
              <h3 className="text-base font-extrabold text-[#3D172D]">Invite Organization Member</h3>
              <button onClick={() => setInviteModalOpen(false)}>
                <X className="w-5 h-5 text-[#756873]" />
              </button>
            </div>

            <form onSubmit={handleSendInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Corporate Email Address</label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@acmecloud.corp"
                  required
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Assigned Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                >
                  <option value="learner">Employee / Learner (Participate & Learn)</option>
                  <option value="trainer">Trainer / Author (Create & Host Activities)</option>
                  <option value="manager">Department Manager (Team Progress & Reports)</option>
                  <option value="admin">Organization Admin (Full Access & Billing)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Department</label>
                <input
                  type="text"
                  value={inviteDept}
                  onChange={(e) => setInviteDept(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F5EFF2]">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#756873]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F]"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

