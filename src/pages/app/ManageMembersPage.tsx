import React, { useState, useEffect } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { AdminLayout } from '../../components/admin/AdminLayout';
import type { TeacherRights, User, UserRole } from '../../types';
import {
  DEFAULT_ACTIVE_TEACHER_RIGHTS,
  TEACHER_RIGHT_LABELS,
} from '../../../shared/permissions';
import { Search, UserPlus, X, ShieldCheck, CheckCircle2, Sliders } from 'lucide-react';

export const ManageMembersPage: React.FC = () => {
  const { addToast } = useQuizbee();
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<User | null>(null);
  const [rightsDraft, setRightsDraft] = useState<TeacherRights>(DEFAULT_ACTIVE_TEACHER_RIGHTS);
  const [statusDraft, setStatusDraft] = useState<'pending' | 'active' | 'suspended'>('active');
  const [savingAuth, setSavingAuth] = useState(false);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'teacher' | 'pending' | 'learner' | 'admin'>('all');
  const [members, setMembers] = useState<User[]>([]);

  const loadMembers = async () => {
    const { ok, data } = await apiRequest<User[]>('/api/auth/users');
    if (ok && Array.isArray(data)) {
      setMembers(data);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, []);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('teacher');
  const [inviteDept, setInviteDept] = useState('Academic Faculty');
  const [lastInviteLink, setLastInviteLink] = useState<string | null>(null);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    const { ok, data } = await apiRequest<{
      success?: boolean;
      error?: string;
      inviteUrl?: string;
    }>('/api/invites', {
      method: 'POST',
      body: JSON.stringify({
        name: inviteName.trim() || undefined,
        email: inviteEmail.trim(),
        role: inviteRole,
        department: inviteDept,
      }),
    });

    if (ok && data?.success) {
      const fullUrl = data.inviteUrl ? `${window.location.origin}${data.inviteUrl}` : null;
      setLastInviteLink(fullUrl);
      addToast({
        type: 'success',
        title: 'Invitation Created',
        message: fullUrl ? `Invite link generated for ${inviteEmail}` : `Invited ${inviteEmail}`,
      });
      setInviteEmail('');
      setInviteName('');
      setInviteModalOpen(false);
    } else {
      addToast({
        type: 'error',
        title: 'Invite Failed',
        message: data?.error || 'Could not create invitation.',
      });
    }
  };

  const handleOpenAuthorization = (user: User) => {
    setEditingTeacher(user);
    setStatusDraft(user.approvalStatus || 'active');
    setRightsDraft({ ...DEFAULT_ACTIVE_TEACHER_RIGHTS, ...(user.teacherRights || {}) });
  };

  const handleSaveAuthorization = async () => {
    if (!editingTeacher) return;
    setSavingAuth(true);
    try {
      const { ok, data } = await apiRequest<{ success?: boolean; user?: User; error?: string }>(
        `/api/admin/users/${editingTeacher.id}/authorization`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            approvalStatus: statusDraft,
            teacherRights: editingTeacher.role === 'teacher' ? rightsDraft : undefined,
          }),
        }
      );
      if (ok && data?.user) {
        setMembers((prev) => prev.map((m) => (m.id === data.user!.id ? data.user! : m)));
        addToast({
          type: 'success',
          title: 'Authorization Saved',
          message: `Updated ${data.user.name}'s access and quiz rights.`,
        });
        setEditingTeacher(null);
      } else {
        addToast({
          type: 'error',
          title: 'Save Failed',
          message: data?.error || 'Could not update authorization.',
        });
      }
    } finally {
      setSavingAuth(false);
    }
  };

  const handleQuickRoleChange = async (user: User, nextRole: UserRole) => {
    const { ok, data } = await apiRequest<{ success?: boolean; user?: User; error?: string }>(
      `/api/admin/users/${user.id}/authorization`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      }
    );
    if (ok && data?.user) {
      setMembers((prev) => prev.map((m) => (m.id === user.id ? data.user! : m)));
      addToast({
        type: 'success',
        title: 'Role Updated',
        message: `${user.name} is now [${nextRole.toUpperCase()}].`,
      });
    } else {
      addToast({ type: 'error', title: 'Update Failed', message: data?.error || 'Could not update role.' });
    }
  };

  const filtered = members.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      (m.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.username || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.department || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (roleFilter === 'pending') return m.role === 'teacher' && m.approvalStatus === 'pending';
    if (roleFilter !== 'all') return m.role === roleFilter;
    return true;
  });

  return (
    <AdminLayout
      title="Teachers, Learners & Quiz Rights"
      subtitle="Approve faculty registrations, grant quiz & course creation rights, and invite campus users."
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {lastInviteLink && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <p className="font-black text-emerald-900">Shareable Invite Link Ready</p>
              <p className="font-mono text-emerald-800 break-all">{lastInviteLink}</p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(lastInviteLink);
                addToast({ type: 'success', title: 'Invite Link Copied' });
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold shrink-0 cursor-pointer"
            >
              Copy Link
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, email, department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#E8DDE4] text-xs font-semibold"
              />
            </div>

            {(['all', 'teacher', 'pending', 'learner', 'admin'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setRoleFilter(tab)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  roleFilter === tab
                    ? 'bg-[#3D172D] text-white'
                    : 'bg-white border border-[#E8DDE4] text-[#756873] hover:text-[#3D172D]'
                }`}
              >
                {tab === 'pending' ? 'Pending Teachers' : tab}
              </button>
            ))}
          </div>

          <button
            onClick={() => setInviteModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite Teacher / Learner</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5EFF2] text-[#756873] uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Name & Account</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Quiz & Course Rights</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFF2]">
                {filtered.map((m) => {
                  const enabledRights =
                    m.role === 'teacher' && m.approvalStatus === 'active'
                      ? Object.entries(m.teacherRights || {}).filter(([, val]) => Boolean(val)).length
                      : 0;
                  return (
                    <tr key={m.id} className="hover:bg-[#FFF8F4]">
                      <td className="p-4">
                        <p className="font-bold text-[#3D172D]">{m.name}</p>
                        <p className="text-[11px] text-[#756873]">{m.email || m.username}</p>
                      </td>
                      <td className="p-4">
                        <select
                          value={m.role}
                          onChange={(e) => handleQuickRoleChange(m, e.target.value as UserRole)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs font-bold capitalize"
                        >
                          <option value="admin">Admin</option>
                          <option value="teacher">Teacher</option>
                          <option value="learner">Learner</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            m.approvalStatus === 'suspended'
                              ? 'bg-rose-100 text-rose-700'
                              : m.approvalStatus === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {m.approvalStatus || 'active'}
                        </span>
                      </td>
                      <td className="p-4">
                        {m.role === 'admin' ? (
                          <span className="text-[11px] font-bold text-rose-700">Full Institution Access</span>
                        ) : m.role === 'teacher' ? (
                          <span className="text-[11px] font-semibold text-[#3D172D]">
                            {m.approvalStatus === 'pending'
                              ? 'Pending Admin Approval'
                              : `${enabledRights} / 8 Rights Enabled`}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#756873]">Student Learning Access</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleOpenAuthorization(m)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3D172D] text-white text-[11px] font-bold hover:bg-[#FF319F] hover:text-[#3D172D] transition-colors cursor-pointer"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>{m.role === 'teacher' ? 'Manage Rights' : 'Access'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Teacher Authorization Modal */}
        {editingTeacher && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-lg w-full border border-[#E8DDE4] shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#F5EFF2] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#FF319F]" />
                  <div>
                    <h3 className="text-base font-black text-[#3D172D]">
                      Authorize: {editingTeacher.name}
                    </h3>
                    <p className="text-[11px] text-[#756873]">
                      Role: <strong className="uppercase">{editingTeacher.role}</strong> • {editingTeacher.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingTeacher(null)}
                  className="p-1.5 rounded-lg text-[#756873] hover:bg-[#F5EFF2]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                    Account Authorization Status
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {(['active', 'pending', 'suspended'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusDraft(st)}
                        className={`py-2 px-3 rounded-xl border font-bold capitalize cursor-pointer ${
                          statusDraft === st
                            ? 'bg-[#3D172D] text-white border-[#3D172D]'
                            : 'bg-[#FFF8F4] text-[#3D172D] border-[#E8DDE4]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {editingTeacher.role === 'teacher' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#3D172D]">
                        Teacher Quiz & Course Rights
                      </label>
                      <button
                        type="button"
                        onClick={() => setRightsDraft(DEFAULT_ACTIVE_TEACHER_RIGHTS)}
                        className="text-[11px] font-bold text-[#FF319F] hover:underline cursor-pointer"
                      >
                        Enable All
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(Object.keys(TEACHER_RIGHT_LABELS) as Array<keyof TeacherRights>).map((key) => (
                        <label
                          key={key}
                          className="flex items-start gap-3 p-3 rounded-2xl border border-[#E8DDE4] hover:bg-[#FFF8F4] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(rightsDraft[key])}
                            onChange={(e) =>
                              setRightsDraft((prev) => ({ ...prev, [key]: e.target.checked }))
                            }
                            className="mt-0.5 rounded accent-[#FF319F]"
                          />
                          <div>
                            <p className="text-xs font-bold text-[#3D172D]">
                              {TEACHER_RIGHT_LABELS[key].label}
                            </p>
                            <p className="text-[11px] text-[#756873]">
                              {TEACHER_RIGHT_LABELS[key].description}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-6 py-4 bg-[#F5EFF2] border-t border-[#E8DDE4] flex justify-end gap-2">
                <button
                  onClick={() => setEditingTeacher(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#756873]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAuthorization}
                  disabled={savingAuth}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#FF319F] text-[#3D172D] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{savingAuth ? 'Saving...' : 'Save Authorization'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Invite Modal */}
        {inviteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-md w-full border border-[#E8DDE4] shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#F5EFF2] flex items-center justify-between">
                <h3 className="text-base font-black text-[#3D172D]">Issue Campus Invitation</h3>
                <button onClick={() => setInviteModalOpen(false)} className="p-1.5 text-[#756873]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSendInvite} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="e.g. Dr. Maya Chen"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="faculty@oakridge.edu"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-bold"
                  >
                    <option value="teacher">Teacher (With Quiz Rights)</option>
                    <option value="learner">Learner / Student</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Department / Subject</label>
                  <input
                    type="text"
                    value={inviteDept}
                    onChange={(e) => setInviteDept(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#FF319F] text-[#3D172D] text-xs font-extrabold cursor-pointer"
                >
                  Generate Invite Link
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
