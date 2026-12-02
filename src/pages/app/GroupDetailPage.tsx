import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import {
  ArrowLeft,
  UserPlus,
  Mail,
  Copy,
  Check,
  Trash2,
  HelpCircle,
  Users2,
  Calendar,
} from 'lucide-react';

export const GroupDetailPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { getGroup, addMemberToGroup, addToast } = useQuizbee();
  const group = getGroup(groupId || '');

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Team Member');
  const [copiedLink, setCopiedLink] = useState(false);

  if (!group) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6 text-center">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDE4] max-w-md">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto mb-3" />
          <h2 className="text-xl font-bold text-[#3D172D] mb-2">Group Not Found</h2>
          <Link to="/trainer/groups" className="px-6 py-2 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]">
            Back to Groups
          </Link>
        </div>
      </div>
    );
  }

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    addMemberToGroup(group.id, {
      name: name.trim(),
      email: email.trim(),
      role,
    });

    setName('');
    setEmail('');
  };

  const handleCopyInviteLink = () => {
    const inviteUrl = `${window.location.origin}/invite/${group.code.toLowerCase()}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    addToast({ type: 'success', title: 'Invite Link Copied', message: inviteUrl });
  };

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
          title={group.name}
          subtitle={`Department: ${group.department} • Code: ${group.code}`}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-5xl mx-auto space-y-8">
            {/* Top Back & Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link
                  to="/trainer/groups"
                  className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: group.color || '#FF319F' }}
                    />
                    <span className="text-xs font-mono font-bold uppercase text-[#756873]">
                      {group.code}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-[#3D172D] mt-0.5">
                    {group.name}
                  </h1>
                </div>
              </div>

              <button
                onClick={handleCopyInviteLink}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#F5EFF2]"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>Copy Group Invite Link</span>
              </button>
            </div>

            {/* Add Member Quick Form */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D172D]">
                Add Individual Member
              </h3>
              <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="px-3.5 py-2 text-xs rounded-xl border border-[#E8DDE4]"
                />
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="px-3.5 py-2 text-xs rounded-xl border border-[#E8DDE4]"
                />
                <input
                  type="text"
                  placeholder="Job Role / Title"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="px-3.5 py-2 text-xs rounded-xl border border-[#E8DDE4]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-colors"
                >
                  + Add Member
                </button>
              </form>
            </div>

            {/* Member Directory Table */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#F5EFF2] flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3D172D]">
                  Cohort Roster ({group.members.length})
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F5EFF2] border-b border-[#E8DDE4] text-[#756873] uppercase font-bold text-[10px] tracking-wider">
                      <th className="p-4">Name</th>
                      <th className="p-4">Corporate Email</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Joined Date</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5EFF2]">
                    {group.members.map((m) => (
                      <tr key={m.id} className="hover:bg-[#FFF8F4] transition-colors">
                        <td className="p-4 font-bold text-[#3D172D]">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[#3D172D] text-white text-[10px] font-bold flex items-center justify-center">
                              {m.name.charAt(0)}
                            </span>
                            <span>{m.name}</span>
                          </div>
                        </td>
                        <td className="p-4 font-mono text-[#756873]">{m.email}</td>
                        <td className="p-4 font-semibold">{m.role}</td>
                        <td className="p-4 text-[#756873]">{m.joinedAt}</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Active
                          </span>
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
    </div>
  );
};

