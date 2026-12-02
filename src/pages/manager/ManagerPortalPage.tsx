import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { ManagerLayout } from '../../components/manager/ManagerLayout';
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  Download,
  Send,
  PlusCircle,
  FileSpreadsheet,
  GraduationCap,
  ClipboardCheck,
  Calendar,
} from 'lucide-react';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar: string;
  title: string;
  assignedActivities: number;
  completedActivities: number;
  complianceStatus: string;
  lastActive: string;
  accuracyPercent: number;
}

interface DepartmentAssignment {
  id: string;
  resourceId: string;
  resourceTitle: string;
  resourceType: string;
  assigneeName: string;
  assigneeEmail: string;
  dueDate: string;
  mandatory: boolean;
  status: string;
  scorePercent: number;
}

export const ManagerPortalPage: React.FC = () => {
  const { currentUser, resources, addToast } = useQuizbee();
  const location = useLocation();

  const currentSection: 'team' | 'assignments' | 'reports' = location.pathname.includes('/assignments')
    ? 'assignments'
    : location.pathname.includes('/reports')
    ? 'reports'
    : 'team';

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState(resources[0]?.id || 'res_sec_2026');
  const [dueDate, setDueDate] = useState('2026-12-30');

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [assignments, setAssignments] = useState<DepartmentAssignment[]>([]);

  const fetchTeam = () => {
    apiRequest<{ team: TeamMember[]; assignments: DepartmentAssignment[] }>('/api/manager/team')
      .then(({ ok, data }) => {
        if (ok) {
          if (Array.isArray(data?.team)) setTeamMembers(data.team);
          if (Array.isArray(data?.assignments)) setAssignments(data.assignments);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  useEffect(() => {
    if (!selectedResource && resources.length > 0) {
      setSelectedResource(resources[0].id);
    }
  }, [resources, selectedResource]);

  const filteredMembers = teamMembers.filter((m) => {
    if (filterStatus === 'all') return true;
    return m.complianceStatus === filterStatus;
  });

  const handleSendReminder = async (memberName: string, memberEmail?: string) => {
    await apiRequest('/api/manager/remind', {
      method: 'POST',
      body: JSON.stringify({ memberName, memberEmail }),
    }).catch(() => {});

    addToast({
      type: 'info',
      title: 'Compliance Ping Delivered',
      message: `Automated Slack/Email reminder dispatched to ${memberName}.`,
    });
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resource = resources.find((r) => r.id === selectedResource);
    await apiRequest('/api/manager/assign', {
      method: 'POST',
      body: JSON.stringify({
        resourceId: selectedResource,
        dueDate,
        mandatory: true,
      }),
    }).catch(() => {});

    fetchTeam();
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
      sanitizeCsv(`Quizbee Department Manager Compliance Audit - ${currentUser?.department || 'Engineering'}`),
      sanitizeCsv(`Manager: ${currentUser?.name || 'Manager'}`),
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
    URL.revokeObjectURL(url);

    addToast({
      type: 'success',
      title: 'CSV Audit Downloaded',
      message: 'Department compliance audit saved to your computer.',
    });
  };

  const completedCount = teamMembers.filter((m) => m.complianceStatus === 'completed').length;
  const overdueCount = teamMembers.filter((m) => m.complianceStatus === 'overdue').length;
  const complianceRate = teamMembers.length ? Math.round((completedCount / teamMembers.length) * 100) : 0;
  const avgTeamAccuracy = teamMembers.length
    ? (teamMembers.reduce((sum, m) => sum + m.accuracyPercent, 0) / teamMembers.length).toFixed(1)
    : '0.0';

  const headerTitle =
    currentSection === 'assignments'
      ? 'Department Assigned Modules'
      : currentSection === 'reports'
      ? 'Department Compliance Audits'
      : `${currentUser?.department || 'Department'} Team Oversight`;

  const headerSubtitle =
    currentSection === 'assignments'
      ? 'Assign mandatory training modules to your direct reports and monitor due dates.'
      : currentSection === 'reports'
      ? 'Export verified SOC 2 and department compliance audit records.'
      : 'Track direct reports compliance progress and nudge pending learners.';

  return (
    <ManagerLayout title={headerTitle} subtitle={headerSubtitle}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#2B1B17] to-[#45271F] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-[#FFC48A] border border-white/10">
              <Users className="w-3.5 h-3.5" />
              <span>Team Oversight & Compliance Management</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              {currentUser?.department || 'Engineering'} Department Dashboard
            </h2>
            <p className="text-xs sm:text-sm text-[#E8DDE4] max-w-2xl">
              Track direct reports completion rates, assign required training tracks with deadlines,
              and download verified audit CSV reports.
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
            <p className="text-2xl font-black text-[#3D172D]">{complianceRate}%</p>
            <p className="text-[11px] text-emerald-600 font-semibold">
              {completedCount} of {teamMembers.length} Direct Reports Certified
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Average Team Accuracy</span>
              <GraduationCap className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">{avgTeamAccuracy}%</p>
            <p className="text-[11px] text-purple-600 font-semibold">Department Performance</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Overdue Learners</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-black text-rose-600">{overdueCount} Learners</p>
            <p className="text-[11px] text-rose-600 font-semibold">Immediate Follow-up Needed</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Assigned Tasks</span>
              <FileSpreadsheet className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">{assignments.length}</p>
            <p className="text-[11px] text-[#756873]">Active Department Tracks</p>
          </div>
        </div>

        {/* Section 1: Team Compliance Roster */}
        {currentSection === 'team' && (
          <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-[#3D172D]">Direct Reports Compliance Roster</h2>
                <p className="text-xs text-[#756873]">
                  Monitor completion status, accuracy scores, and send instant compliance alerts.
                </p>
              </div>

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
                    <th className="py-3 px-3">Corporate Email</th>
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
                          {member.complianceStatus.replace('_', ' ')} ({member.completedActivities}/
                          {member.assignedActivities})
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-bold text-[#3D172D]">{member.accuracyPercent}%</span>
                      </td>

                      <td className="py-3.5 px-3 text-[#756873]">{member.lastActive}</td>

                      <td className="py-3.5 px-3 text-right">
                        {member.complianceStatus !== 'completed' ? (
                          <button
                            onClick={() => handleSendReminder(member.name, member.email)}
                            className="px-2.5 py-1 rounded-lg bg-[#FFF8F4] border border-[#FFC48A] text-[#3D172D] font-bold text-[11px] hover:bg-[#FF319F] hover:border-[#FF319F] transition-all flex items-center gap-1 ml-auto cursor-pointer"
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
        )}

        {/* Section 2: Assigned Modules Table */}
        {currentSection === 'assignments' && (
          <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-[#3D172D]">Department Learning Assignments</h2>
                <p className="text-xs text-[#756873]">
                  Live list of modules pushed to learners in your department.
                </p>
              </div>
              <button
                onClick={() => setIsAssignModalOpen(true)}
                className="px-4 py-2 rounded-full bg-[#FF319F] text-[#3D172D] font-extrabold text-xs hover:bg-[#ff4aa8] cursor-pointer flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>+ New Team Assignment</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DDE4] text-[#756873] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Module Title</th>
                    <th className="py-3 px-3">Assignee</th>
                    <th className="py-3 px-3">Due Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EFF2]">
                  {assignments.map((asgn) => (
                    <tr key={asgn.id} className="hover:bg-[#FFF8F4]/50">
                      <td className="py-3.5 px-3 font-bold text-[#3D172D]">{asgn.resourceTitle}</td>
                      <td className="py-3.5 px-3 text-[#756873]">
                        {asgn.assigneeName} ({asgn.assigneeEmail})
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[#756873] flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-amber-600" />
                        <span>{asgn.dueDate}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            asgn.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {asgn.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-[#3D172D]">
                        {asgn.status === 'completed' ? `${asgn.scorePercent}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section 3: Department Audits */}
        {currentSection === 'reports' && (
          <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-[#3D172D]">SOC 2 & Department Compliance Audit</h2>
                <p className="text-xs text-[#756873]">
                  Download audit-verified spreadsheet reports scoped strictly to {currentUser?.department || 'your department'}.
                </p>
              </div>
              <button
                onClick={handleExportCsv}
                className="px-5 py-2.5 rounded-full bg-[#3D172D] text-white font-bold text-xs hover:bg-[#FF319F] hover:text-[#3D172D] transition-all cursor-pointer flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Verified Department CSV</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teamMembers.map((member) => (
                <div
                  key={member.id}
                  className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="w-9 h-9 rounded-full object-cover border border-[#E8DDE4]"
                    />
                    <div>
                      <p className="font-bold text-[#3D172D]">{member.name}</p>
                      <p className="text-[11px] text-[#756873]">{member.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-[#3D172D]">{member.accuracyPercent}% Accuracy</p>
                    <p className="text-[11px] font-semibold text-emerald-700 capitalize">
                      {member.complianceStatus.replace('_', ' ')} ({member.completedActivities}/
                      {member.assignedActivities})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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
                    Select Published Module:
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
                    All {teamMembers.length} team members will immediately receive this assignment on
                    their Learner Portal due by {dueDate}.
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
      </div>
    </ManagerLayout>
  );
};
