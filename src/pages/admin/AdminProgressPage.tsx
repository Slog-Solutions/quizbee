import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { apiRequest } from '../../utils/api';
import { useQuizbee } from '../../context/QuizbeeContext';
import type { AssignmentItem, AttemptItem, ClassItem, Course, User } from '../../types';
import { Download, Filter, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';

interface AdminProgressPageProps {
  mode?: 'progress' | 'audit';
}

export const AdminProgressPage: React.FC<AdminProgressPageProps> = ({ mode = 'progress' }) => {
  const { classes, courses, allUsers, addToast } = useQuizbee();

  const [classId, setClassId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [learnerId, setLearnerId] = useState('');
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);

  const [auditEvents, setAuditEvents] = useState<
    Array<{ id: string; event: string; details: string; actor: string; actorRole: string; status: string; ip: string; timestamp: string }>
  >([]);

  const learners = allUsers.filter((u: User) => u.role === 'learner');

  const loadProgress = async () => {
    const params = new URLSearchParams();
    if (classId) params.set('classId', classId);
    if (courseId) params.set('courseId', courseId);
    if (learnerId) params.set('learnerId', learnerId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const { ok, data } = await apiRequest<{ assignments: AssignmentItem[]; attempts: AttemptItem[] }>(
      `/api/admin/progress${qs}`
    );
    if (ok && data) {
      setAssignments(data.assignments || []);
      setAttempts(data.attempts || []);
    }
  };

  useEffect(() => {
    if (mode === 'audit') {
      apiRequest<typeof auditEvents>('/api/audit').then(({ ok, data }) => {
        if (ok && Array.isArray(data)) setAuditEvents(data);
      });
    } else {
      void loadProgress();
    }
  }, [mode, classId, courseId, learnerId]);

  const handleExportProgressCsv = () => {
    const sanitize = (v: unknown) => {
      const s = String(v ?? '').replace(/"/g, '""');
      return /^[=+\-@\t\r]/.test(s) ? `"'${s}"` : `"${s}"`;
    };
    const headers = ['Learner', 'Email', 'Activity', 'Class', 'Status', 'Score (%)', 'Due Date'];
    const rows = assignments.map((a) => [
      sanitize(a.assigneeName),
      sanitize(a.assigneeEmail),
      sanitize(a.resourceTitle),
      sanitize(a.className || a.department),
      sanitize(a.status),
      a.scorePercent,
      sanitize(a.dueDate),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Campus_Progress_Report.csv';
    link.click();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', title: 'CSV Exported' });
  };

  if (mode === 'audit') {
    return (
      <AdminLayout
        title="Security & Authorization Audit Log"
        subtitle="Immutable record of sign-ins, teacher right updates, assignments, and RBAC checks."
      >
        <div className="max-w-6xl mx-auto bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F5EFF2] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-rose-600" />
            <h2 className="text-sm font-black text-[#3D172D]">Recent Audit Events ({auditEvents.length})</h2>
          </div>
          <div className="divide-y divide-[#F5EFF2]">
            {auditEvents.map((ev) => (
              <div key={ev.id} className="p-4 flex items-start justify-between gap-4 text-xs">
                <div className="flex items-start gap-3">
                  {ev.status === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold text-[#3D172D]">{ev.event}</p>
                    <p className="text-[#756873]">{ev.details}</p>
                    <p className="text-[10px] text-[#756873] mt-0.5">
                      Actor: <span className="font-semibold">{ev.actor}</span> ({ev.actorRole})
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#756873] shrink-0">
                  {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Campus Progress Analytics"
      subtitle="Filter assignments and quiz attempt scores by class, course, or student."
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D172D]">
              <Filter className="w-4 h-4 text-[#FF319F]" />
              <span>Filters:</span>
            </div>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold bg-[#FFF8F4]"
            >
              <option value="">All Classes</option>
              {classes.map((c: ClassItem) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold bg-[#FFF8F4]"
            >
              <option value="">All Courses</option>
              {courses.map((c: Course) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              value={learnerId}
              onChange={(e) => setLearnerId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold bg-[#FFF8F4]"
            >
              <option value="">All Learners</option>
              {learners.map((u: User) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleExportProgressCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF319F] text-[#3D172D] text-xs font-extrabold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Assignments Table */}
        <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F5EFF2]">
            <h2 className="text-sm font-black text-[#3D172D]">
              Assignments ({assignments.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5EFF2] text-[#756873] uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Learner</th>
                  <th className="p-4">Activity</th>
                  <th className="p-4">Class / Subject</th>
                  <th className="p-4">Due Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFF2]">
                {assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-[#FFF8F4]">
                    <td className="p-4 font-bold text-[#3D172D]">{a.assigneeName}</td>
                    <td className="p-4">{a.resourceTitle}</td>
                    <td className="p-4 text-[#756873]">{a.className || a.department}</td>
                    <td className="p-4 font-mono">{a.dueDate}</td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          a.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="p-4 text-right font-mono font-bold">{a.scorePercent}%</td>
                  </tr>
                ))}
                {assignments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[#756873]">
                      No assignments match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Attempts Table */}
        <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F5EFF2]">
            <h2 className="text-sm font-black text-[#3D172D]">
              Recorded Quiz Attempts ({attempts.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5EFF2] text-[#756873] uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Learner</th>
                  <th className="p-4">Quiz / Activity</th>
                  <th className="p-4">Session PIN</th>
                  <th className="p-4">Points</th>
                  <th className="p-4 text-right">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFF2]">
                {attempts.map((att) => (
                  <tr key={att.id} className="hover:bg-[#FFF8F4]">
                    <td className="p-4 font-bold text-[#3D172D]">{att.name}</td>
                    <td className="p-4">{att.resourceTitle || att.resourceId}</td>
                    <td className="p-4 font-mono">{att.joinCode || 'Self-Paced'}</td>
                    <td className="p-4 font-mono">{att.score}</td>
                    <td className="p-4 text-right font-mono font-bold text-emerald-700">
                      {att.accuracyPercent}%
                    </td>
                  </tr>
                ))}
                {attempts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-[#756873]">
                      No quiz attempts recorded for this filter yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
