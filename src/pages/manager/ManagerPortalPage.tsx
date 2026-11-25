import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { Logo } from '../../components/common/Logo';
import {
  Briefcase,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Download,
  Send,
  PlusCircle,
  FileSpreadsheet,
  LogOut,
  GraduationCap,
  ShieldAlert,
  ArrowRight,
  Filter,
} from 'lucide-react';

export const ManagerPortalPage: React.FC = () => {
  const { currentUser, resources, courses, addToast, logout } = useQuizbee();
  const navigate = useNavigate();

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState(resources[0]?.id || '');
  const [dueDate, setDueDate] = useState('2026-12-01');

  // Department Team Members
  const [teamMembers, setTeamMembers] = useState([
    {
      id: 'usr_learner_1',
      name: 'Alex Rivera',
      email: 'learner@quizbee.com',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      role: 'learner',
      title: 'Full-Stack Software Engineer',
      assignedActivities: 3,
      completedActivities: 3,
      complianceStatus: 'completed',
      lastActive: 'Today, 11:20 AM',
      accuracyPercent: 94,
    },
    {
      id: 'tm_2',
      name: 'Jessica Wu',
      email: 'j.wu@acmecloud.internal',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      role: 'learner',
      title: 'Senior DevOps Specialist',
      assignedActivities: 3,
      completedActivities: 2,
      complianceStatus: 'in_progress',
      lastActive: 'Yesterday',
      accuracyPercent: 88,
    },
    {
      id: 'tm_3',
      name: 'David Kim',
      email: 'd.kim@acmecloud.internal',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      role: 'learner',
      title: 'Cloud Security Analyst',
      assignedActivities: 3,
      completedActivities: 3,
      complianceStatus: 'completed',
      lastActive: 'Nov 12, 2026',
      accuracyPercent: 98,
    },
    {
      id: 'tm_4',
      name: 'Priya Sharma',
      email: 'p.sharma@acmecloud.internal',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      role: 'learner',
      title: 'Data Platform Engineer',
      assignedActivities: 3,
      completedActivities: 1,
      complianceStatus: 'overdue',
      lastActive: 'Nov 04, 2026',
      accuracyPercent: 76,
    },
  ]);

  const filteredMembers = teamMembers.filter((m) => {
    if (filterStatus === 'all') return true;
    return m.complianceStatus === filterStatus;
  });

  const handleSendReminder = (memberName: string) => {
    addToast({
      type: 'info',
      title: 'Compliance Ping Delivered',
      message: `Automated Slack/Email reminder dispatched to ${memberName}.`,
    });
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resource = resources.find((r) => r.id === selectedResource);
    await apiRequest('/api/groups/grp_eng/assign', {
      method: 'POST',
      body: JSON.stringify({
        resourceId: selectedResource,
        resourceTitle: resource?.title || 'Selected Module',
        dueDate,
      }),
    }).catch(() => {});

    addToast({
      type: 'success',
      title: 'Activity Assigned to Department',
      message: `"${resource?.title || 'Selected Module'}" assigned to ${teamMembers.length} team members due by ${dueDate}.`,
    });
    setIsAssignModalOpen(false);
  };

  const sanitizeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return /^[=+\-@\t\r]/.test(str) ? `"'${str}"` : `"${str}"`;
  };

  const handleExportCsv = () => {
    const headers = ['Learner Name', 'Email', 'Job Title', 'Status', 'Accuracy (%)', 'Completed Count'];
    const rows = teamMembers.map((m) => [
      sanitizeCsv(m.name),
      sanitizeCsv(m.email),
      sanitizeCsv(m.title),
      sanitizeCsv(m.complianceStatus),
      `${m.accuracyPercent}%`,
      `${m.completedActivities}/${m.assignedActivities}`,
    ]);

    const csvContent = [
      `"Quizbee Department Manager Compliance Audit - ${currentUser.department || 'Engineering'}"`,
      `"Manager: ${currentUser.name}"`,
      `"Generated: ${new Date().toISOString()}"`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `department-compliance-${Date.now()}.csv`;
    a.click();

    addToast({
      type: 'success',
      title: 'CSV Audit Downloaded',
      message: 'Department compliance audit saved to your computer.',
    });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col">
      {/* Top Manager Header */}
      <header className="bg-white border-b border-[#E8DDE4] sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo size="sm" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
              <Briefcase className="w-3.5 h-3.5 text-amber-600" />
              <span>Manager Portal • {currentUser.department || 'Engineering'}</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/learn"
              className="px-3 py-1.5 rounded-xl font-bold text-xs text-[#3D172D] bg-[#FFF8F4] border border-[#E8DDE4] hover:border-[#FF319F] transition-all flex items-center gap-1.5"
            >
              <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
              <span>My Learner View</span>
            </Link>

            <div className="flex items-center gap-2 border-l border-[#E8DDE4] pl-3">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full border border-amber-300 object-cover"
              />
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-[#3D172D] leading-none">{currentUser.name}</p>
                <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">
                  Department Manager
                </p>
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

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#2B1B17] to-[#45271F] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-[#FFC48A] border border-white/10">
              <Users className="w-3.5 h-3.5" />
              <span>Team Oversight & Compliance Management</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {currentUser.department || 'Engineering'} Department Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#E8DDE4] max-w-2xl">
              Track team learning progress, enforce SOC 2 and security training deadlines, assign
              interactive modules, and export verified audit trails.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setIsAssignModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-[#FF319F] text-[#3D172D] font-bold text-xs hover:bg-[#ff4aa8] transition-all flex items-center gap-1.5 shadow-md shadow-[#FF319F]/20 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#3D172D]" />
              <span>Assign Activity to Team</span>
            </button>
            <button
              onClick={handleExportCsv}
              className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-all flex items-center gap-1.5 border border-white/20 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#FFC48A]" />
              <span>Export CSV Audit</span>
            </button>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Department Compliance</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">75%</p>
            <p className="text-[11px] text-emerald-600 font-semibold">3 of 4 Direct Reports On Track</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Average Team Accuracy</span>
              <GraduationCap className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">89.0%</p>
            <p className="text-[11px] text-purple-600 font-semibold">+4.2% from previous quarter</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Overdue Activities</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-black text-rose-600">1 Learner</p>
            <p className="text-[11px] text-rose-600 font-semibold">Priya Sharma (SOC 2 Training)</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Active Curricula</span>
              <FileSpreadsheet className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">3 Modules</p>
            <p className="text-[11px] text-[#756873]">Mandatory Q4 Security Pathway</p>
          </div>
        </div>

        {/* Team Roster Table */}
        <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-[#3D172D]">Direct Reports Compliance Roster</h2>
              <p className="text-xs text-[#756873]">
                Monitor completion status, accuracy scores, and send instant compliance alerts.
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1.5 bg-[#FFF8F4] p-1 rounded-xl border border-[#E8DDE4] text-xs">
              {['all', 'completed', 'in_progress', 'overdue'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-2.5 py-1 rounded-lg font-bold capitalize transition-all cursor-pointer ${
                    filterStatus === status
                      ? 'bg-white text-[#3D172D] shadow-xs border border-[#E8DDE4]'
                      : 'text-[#756873] hover:text-[#3D172D]'
                  }`}
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DDE4] text-[#756873] uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Direct Report</th>
                  <th className="py-3 px-3">Role / Email</th>
                  <th className="py-3 px-3">Completion Status</th>
                  <th className="py-3 px-3">Accuracy Score</th>
                  <th className="py-3 px-3">Last Active</th>
                  <th className="py-3 px-3 text-right">Manager Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFF2]">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-[#FFF8F4]/50 transition-colors">
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className="w-8 h-8 rounded-full object-cover border border-[#E8DDE4]"
                        />
                        <div>
                          <p className="font-bold text-[#3D172D]">{member.name}</p>
                          <p className="text-[10px] text-[#756873]">{member.title}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <span className="font-mono text-[#756873]">{member.email}</span>
                    </td>

                    <td className="py-3.5 px-3">
                      <span
                        className={`font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border text-[10px] ${
                          member.complianceStatus === 'completed'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : member.complianceStatus === 'in_progress'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-rose-100 text-rose-800 border-rose-300'
                        }`}
                      >
                        {member.complianceStatus.replace('_', ' ')} (
                        {member.completedActivities}/{member.assignedActivities})
                      </span>
                    </td>

                    <td className="py-3.5 px-3">
                      <span className="font-bold text-[#3D172D]">{member.accuracyPercent}%</span>
                    </td>

                    <td className="py-3.5 px-3 text-[#756873]">{member.lastActive}</td>

                    <td className="py-3.5 px-3 text-right">
                      {member.complianceStatus !== 'completed' ? (
                        <button
                          onClick={() => handleSendReminder(member.name)}
                          className="px-2.5 py-1 rounded-lg bg-[#FFF8F4] border border-[#FFC48A] text-[#3D172D] font-bold text-[11px] hover:bg-[#FF319F] hover:border-[#FF319F] hover:text-[#3D172D] transition-all flex items-center gap-1 ml-auto cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Send Ping</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 justify-end">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Certified</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Assign Modal */}
        {isAssignModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full border border-[#E8DDE4] shadow-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#E8DDE4] pb-3">
                <h3 className="font-black text-lg text-[#3D172D]">Assign Learning Activity</h3>
                <button
                  onClick={() => setIsAssignModalOpen(false)}
                  className="text-[#756873] hover:text-[#3D172D] font-bold text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAssignSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">
                    Select Quiz or Course:
                  </label>
                  <select
                    value={selectedResource}
                    onChange={(e) => setSelectedResource(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-bold text-[#3D172D]"
                  >
                    {resources.map((r) => (
                      <option key={r.id} value={r.id}>
                        [{r.type.toUpperCase()}] {r.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">
                    Completion Due Date:
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-bold text-[#3D172D]"
                  />
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                  <p className="font-bold">Automated Enforcement Notice:</p>
                  <p className="text-[11px]">
                    All {teamMembers.length} team members will receive notifications and calendar
                    invites to complete this activity prior to {dueDate}.
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAssignModalOpen(false)}
                    className="flex-1 py-2 rounded-xl border border-[#E8DDE4] font-bold text-xs text-[#756873] hover:bg-[#FFF8F4] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-[#FF319F] text-[#3D172D] font-bold text-xs hover:bg-[#ff4aa8] cursor-pointer"
                  >
                    Confirm Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

