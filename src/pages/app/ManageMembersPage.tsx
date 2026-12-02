import React, { useState, useEffect } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { UserRole } from '../../types';
import { Search, UserPlus, X } from 'lucide-react';

export const ManageMembersPage: React.FC = () => {
  const { updateUserRole, addToast } = useQuizbee();
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  const [members, setMembers] = useState<
    Array<{ id: string; name: string; email: string; role: string; department: string; status: string }>
  >([]);

  useEffect(() => {
    apiRequest<Array<{ id: string; name: string; email: string; role: string; department?: string; status?: string }>>(
      '/api/auth/users'
    )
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
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('learner');
  const [inviteDept, setInviteDept] = useState('Engineering');

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    const { ok, data } = await apiRequest<{
      success?: boolean;
      error?: string;
      inviteUrl?: string;
      invite?: { id: string; name: string; email: string; role: string; department: string };
      user?: { id: string; name: string; email: string; role: string; department: string; status: string };
    }>('/api/auth/invite', {
      method: 'POST',
      body: JSON.stringify({
        name: inviteName.trim() || undefined,
        email: inviteEmail.trim(),
        role: inviteRole,
        department: inviteDept,
      }),
    });

    if (ok && (data?.user || data?.invite)) {
      const added = data.user || {
        id: data.invite!.id,
        name: data.invite!.name || inviteEmail.trim(),
        email: data.invite!.email,
        role: data.invite!.role,
        department: data.invite!.department || inviteDept,
        status: 'Pending Invite',
      };
      setMembers((prev) => [added, ...prev]);
      addToast({
        type: 'success',
        title: 'Invitation Issued',
        message: data.inviteUrl
          ? `Share invite link: ${data.inviteUrl}`
          : `Invited ${inviteEmail} as ${inviteRole.toUpperCase()}`,
      });
      setInviteEmail('');
      setInviteName('');
      setInviteModalOpen(false);
    } else {
      addToast({
        type: 'error',
        title: 'Invite Failed',
        message: data?.error || 'Could not invite member.',
      });
    }
  };

  const handleRoleUpdate = (id: string, name: string, role: UserRole) => {
    updateUserRole(id, role);
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)));
    addToast({
      type: 'success',
      title: 'Role Updated',
      message: `${name} reassigned to [${role.toUpperCase()}].`,
    });
  };

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout
      title="Organization Member Directory"
      subtitle="Invite employees, provision role clearances, and manage corporate access."
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-rose-500 shadow-xs"
            />
          </div>

          <button
            onClick={() => setInviteModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm hover:scale-105 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#3D172D]" />
            <span>Invite Organization Member</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F5EFF2] border-b border-[#E8DDE4] text-[#756873] uppercase font-bold text-[10px] tracking-wider">
                  <th className="p-4">User</th>
                  <th className="p-4">Corporate Role</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Modify Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFF2]">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FFF8F4] transition-colors">
                    <td className="p-4 font-bold text-[#3D172D]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#3D172D] text-white font-extrabold flex items-center justify-center text-xs">
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-extrabold">{m.name}</p>
                          <span className="font-mono text-[#756873] text-[11px] font-normal">{m.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          m.role === 'admin'
                            ? 'bg-rose-100 text-rose-800'
                            : m.role === 'trainer'
                            ? 'bg-purple-100 text-purple-800'
                            : m.role === 'manager'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-[#21151E]">{m.department}</td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          m.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleUpdate(m.id, m.name, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs font-bold text-[#3D172D] cursor-pointer"
                      >
                        <option value="learner">Learner</option>
                        <option value="manager">Manager</option>
                        <option value="trainer">Trainer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E8DDE4]">
            <div className="flex items-center justify-between border-b border-[#F5EFF2] pb-3">
              <h3 className="text-base font-extrabold text-[#3D172D]">Invite Organization Member</h3>
              <button onClick={() => setInviteModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#756873]" />
              </button>
            </div>

            <form onSubmit={handleSendInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Full Name</label>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Corporate Email Address</label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@quizbee.com"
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
                  <option value="learner">Employee / Learner (Portal: /learn)</option>
                  <option value="trainer">Trainer / Author (Portal: /trainer)</option>
                  <option value="manager">Department Manager (Portal: /manager)</option>
                  <option value="admin">Organization Admin (Portal: /admin)</option>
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
                  className="px-4 py-2 text-xs font-bold text-[#756873] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] cursor-pointer"
                >
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
