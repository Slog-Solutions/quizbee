import React, { useEffect, useState } from 'react';
import { PortalShell } from '../../layouts/PortalShell';
import { schoolAdminNavItems } from '../../config/nav/schoolAdmin';
import { useAuth } from '../../context/AuthContext';
import { Can } from '../../components/auth/Can';
import { apiRequest } from '../../utils/api';
import { ClassItem, Organization, User } from '../../types';
import { Building2, Users, BookOpen, Send } from 'lucide-react';

interface SchoolAdminPortalPageProps {
  section?: string;
}

export const SchoolAdminPortalPage: React.FC<SchoolAdminPortalPageProps> = ({ section = 'overview' }) => {
  const { currentUser } = useAuth();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'teacher' | 'student'>('teacher');
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<Organization[]>('/api/orgs'),
      apiRequest<User[]>('/api/auth/users'),
      apiRequest<ClassItem[]>('/api/classes'),
    ])
      .then(([oRes, uRes, cRes]) => {
        if (oRes.ok && Array.isArray(oRes.data)) setOrgs(oRes.data);
        if (uRes.ok && Array.isArray(uRes.data)) setUsers(uRes.data);
        if (cRes.ok && Array.isArray(cRes.data)) setClasses(cRes.data);
      })
      .catch(() => {});
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const { ok, data } = await apiRequest<{ success?: boolean; inviteUrl?: string; error?: string }>(
      '/api/invites',
      {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
        }),
      }
    );
    if (ok && data?.success) {
      setInviteNotice(`Invitation created (${data.inviteUrl})`);
      setInviteEmail('');
    } else {
      setInviteNotice(data?.error || 'Could not issue invite.');
    }
  };

  return (
    <PortalShell portalTitle="School Admin Console" navItems={schoolAdminNavItems}>
      <div className="max-w-6xl mx-auto p-6 sm:p-8 space-y-6">
        <div className="bg-gradient-to-r from-[#2B1020] to-[#3D172D] text-white rounded-3xl p-6 sm:p-8 space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FFC48A]">
            School Scope • {orgs[0]?.name || currentUser?.organizationName}
          </span>
          <h1 className="text-2xl font-black">School Administration ({section.toUpperCase()})</h1>
          <p className="text-xs text-white/80">
            Strictly scoped to your campus ({users.length} users, {classes.length} classes).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 flex items-center gap-3">
            <Building2 className="w-8 h-8 text-indigo-600" />
            <div>
              <p className="text-xs text-[#756873] font-bold">Scoped Schools</p>
              <p className="text-xl font-black text-[#3D172D]">{orgs.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 flex items-center gap-3">
            <Users className="w-8 h-8 text-emerald-600" />
            <div>
              <p className="text-xs text-[#756873] font-bold">Campus Accounts</p>
              <p className="text-xl font-black text-[#3D172D]">{users.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-[#FF319F]" />
            <div>
              <p className="text-xs text-[#756873] font-bold">School Classes</p>
              <p className="text-xl font-black text-[#3D172D]">{classes.length}</p>
            </div>
          </div>
        </div>

        <Can perform="org.users.invite">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-4">
            <h2 className="text-base font-black text-[#3D172D]">Invite Teacher or Staff</h2>
            <form onSubmit={handleInvite} className="flex flex-wrap gap-2">
              <input
                type="email"
                placeholder="educator@school.edu"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
                className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'teacher' | 'student')}
                className="px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-bold"
              >
                <option value="teacher">Teacher</option>
                <option value="student">Student</option>
              </select>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#3D172D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Invite</span>
              </button>
            </form>
            {inviteNotice && <p className="text-xs font-bold text-emerald-700">{inviteNotice}</p>}
          </div>
        </Can>
      </div>
    </PortalShell>
  );
};
