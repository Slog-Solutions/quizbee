import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { DEFAULT_ACTIVE_TEACHER_RIGHTS } from '../../../shared/permissions';
import type { AttemptItem, Organization, User } from '../../types';
import {
  ShieldCheck,
  Users,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  Clock,
  TrendingUp,
  UserCheck,
  ArrowRight,
  Lock,
  Sparkles,
} from 'lucide-react';

interface AdminDashboardData {
  organization?: Organization;
  kpis: {
    totalUsers: number;
    totalTeachers: number;
    pendingTeachers: number;
    totalLearners: number;
    totalClasses: number;
    totalCourses: number;
    totalQuizzes: number;
    publishedQuizzes: number;
    activeSessions: number;
    totalAssignments: number;
    completedAssignments: number;
    assignmentCompletionRate: number;
    averageScorePercent: number;
    totalAttempts: number;
  };
  pendingTeachers: User[];
  teachers: Array<User & { classesCount?: number; quizzesCount?: number }>;
  classProgress: Array<{
    id: string;
    name: string;
    subject: string;
    gradeLevel: string;
    joinCode: string;
    teacherName: string;
    learnerCount: number;
    totalAssignments: number;
    completedAssignments: number;
    completionRate: number;
    averageScore: number;
  }>;
  courseProgress: Array<{
    id: string;
    title: string;
    status: string;
    moduleCount: number;
    attemptCount: number;
    completionRate: number;
    averageScore: number;
  }>;
  learnerProgress: Array<{
    id: string;
    name: string;
    email?: string;
    username?: string;
    enrolledClassCount: number;
    assignedCount: number;
    completedCount: number;
    attemptCount: number;
    averageAccuracy: number;
  }>;
  recentAttempts: AttemptItem[];
}

export const AdminPortalPage: React.FC = () => {
  const { addToast } = useQuizbee();
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [campusAiLoading, setCampusAiLoading] = useState(false);
  const [campusAi, setCampusAi] = useState<{
    provider?: string;
    summary: string;
    strengths: string[];
    priorities: string[];
  } | null>(null);

  const handleAnalyzeCampus = async () => {
    if (!dashboard) return;
    setCampusAiLoading(true);
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        error?: string;
        analysis?: { provider?: string; summary: string; strengths: string[]; priorities: string[] };
      }>('/api/ai/analyze-campus', {
        method: 'POST',
        body: JSON.stringify({
          kpis: dashboard.kpis,
          classProgress: dashboard.classProgress,
          courseProgress: dashboard.courseProgress,
        }),
      });
      if (!ok || !data?.analysis) {
        addToast({
          title: 'Campus AI Unavailable',
          message: data?.error || 'Could not generate campus insights.',
          type: 'error',
        });
        return;
      }
      setCampusAi(data.analysis);
    } finally {
      setCampusAiLoading(false);
    }
  };

  const loadDashboard = async () => {
    try {
      const { ok, data } = await apiRequest<AdminDashboardData>('/api/admin/dashboard');
      if (ok && data?.kpis) {
        setDashboard(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const handleApproveTeacher = async (teacher: User) => {
    setUpdatingId(teacher.id);
    try {
      const { ok, data } = await apiRequest<{ success?: boolean; error?: string }>(
        `/api/admin/users/${teacher.id}/authorization`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            approvalStatus: 'active',
            teacherRights: DEFAULT_ACTIVE_TEACHER_RIGHTS,
          }),
        }
      );
      if (ok && data?.success) {
        addToast({
          type: 'success',
          title: 'Teacher Authorized',
          message: `${teacher.name} can now create quizzes, courses, and assignments.`,
        });
        await loadDashboard();
      } else {
        addToast({
          type: 'error',
          title: 'Authorization Failed',
          message: data?.error || 'Could not approve teacher.',
        });
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const kpis = dashboard?.kpis;

  return (
    <AdminLayout
      title="Campus Dashboard & Authorization"
      subtitle="Monitor institution-wide learner progress, approve teachers, and assign quiz-making rights."
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Hero Banner */}
        <div className="bg-gradient-to-r from-[#3D172D] to-[#5C2344] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-[#FFC48A] border border-white/10">
              <Lock className="w-3.5 h-3.5" />
              <span>{dashboard?.organization?.name || 'School & College Administration'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Academic Overview & Teacher Rights
            </h2>
            <p className="text-xs sm:text-sm text-[#E8DDE4] max-w-2xl">
              Track class and course completion, review student quiz performance, and control which
              teachers are authorized to create quizzes, assignments, and live sessions.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/members"
              className="px-4 py-2.5 rounded-xl bg-white text-[#3D172D] font-bold text-xs hover:bg-[#FFF8F4] transition-all flex items-center gap-1.5 shadow-sm"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#FF319F]" />
              <span>Manage Teachers & Rights</span>
            </Link>
            <Link
              to="/admin/progress"
              className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-all flex items-center gap-1.5 border border-white/20"
            >
              <TrendingUp className="w-3.5 h-3.5 text-[#FFC48A]" />
              <span>Full Progress Report</span>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Faculty / Teachers</span>
              <Users className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">
              {loading ? '...' : kpis?.totalTeachers ?? 0}
            </p>
            <p className="text-[11px] font-semibold text-amber-600">
              {kpis?.pendingTeachers || 0} pending approval
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Enrolled Learners</span>
              <GraduationCap className="w-4 h-4 text-sky-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">
              {loading ? '...' : kpis?.totalLearners ?? 0}
            </p>
            <p className="text-[11px] text-[#756873] font-semibold">
              Across {kpis?.totalClasses ?? 0} active classes
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Quizzes & Courses</span>
              <BookOpen className="w-4 h-4 text-[#FF319F]" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">
              {loading ? '...' : `${kpis?.publishedQuizzes ?? 0} / ${kpis?.totalCourses ?? 0}`}
            </p>
            <p className="text-[11px] text-[#756873] font-semibold">
              Published quizzes / courses
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E8DDE4] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#756873]">Assignment Completion</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-[#3D172D]">
              {loading ? '...' : `${kpis?.assignmentCompletionRate ?? 0}%`}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold">
              Avg Quiz Score: {kpis?.averageScorePercent ?? 0}%
            </p>
          </div>
        </div>

        {/* Pending Teacher Approvals */}
        {dashboard && dashboard.pendingTeachers.length > 0 && (
          <div className="bg-amber-50/80 border border-amber-200 rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-sm font-black text-[#3D172D]">
                    Pending Teacher Authorizations ({dashboard.pendingTeachers.length})
                  </h3>
                  <p className="text-xs text-[#756873]">
                    These teachers cannot create quizzes, courses, or live sessions until approved.
                  </p>
                </div>
              </div>
              <Link
                to="/admin/members"
                className="text-xs font-bold text-[#FF319F] hover:underline flex items-center gap-1"
              >
                <span>Customize Permissions</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dashboard.pendingTeachers.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl border border-amber-200 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-black text-[#3D172D] truncate">{t.name}</p>
                    <p className="text-xs text-[#756873] truncate">
                      {t.email} • {t.department || 'Faculty'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleApproveTeacher(t)}
                    disabled={updatingId === t.id}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {updatingId === t.id ? 'Approving...' : 'Approve & Grant Quiz Rights'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Class & Course Progress Grid */}
        {dashboard && (
          <div className="bg-gradient-to-r from-[#3D172D] to-[#2B1020] rounded-3xl p-6 text-white shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#FFC48A] mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                  <span>AI Campus Academic Advisor</span>
                </div>
                <h3 className="text-base font-extrabold">
                  Executive Insights Across Teachers, Classes &amp; Courses
                </h3>
              </div>
              <button
                type="button"
                disabled={campusAiLoading}
                onClick={handleAnalyzeCampus}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{campusAiLoading ? 'Analyzing Campus...' : campusAi ? 'Refresh AI Insights' : 'Analyze Campus Progress'}</span>
              </button>
            </div>

            {campusAi && (
              <div className="pt-4 border-t border-white/15 space-y-3 text-xs">
                <p className="text-sm text-white/95 leading-relaxed">{campusAi.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 space-y-1.5">
                    <p className="text-[10px] font-black uppercase text-emerald-300">Campus Strengths</p>
                    <ul className="list-disc list-inside space-y-1 text-white/85">
                      {campusAi.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 space-y-1.5">
                    <p className="text-[10px] font-black uppercase text-[#FFC48A]">Recommended Priorities</p>
                    <ul className="list-disc list-inside space-y-1 text-white/85">
                      {campusAi.priorities.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Class Progress */}
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#3D172D]">Class Progress & Scores</h3>
              <Link to="/admin/progress" className="text-xs font-bold text-[#FF319F] hover:underline">
                Details →
              </Link>
            </div>

            <div className="space-y-3">
              {(dashboard?.classProgress || []).map((cls) => (
                <div key={cls.id} className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#3D172D] truncate">{cls.name}</p>
                      <p className="text-[11px] text-[#756873]">
                        {cls.teacherName} • {cls.learnerCount} learners • Code{' '}
                        <span className="font-mono font-bold">{cls.joinCode}</span>
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-white border border-[#E8DDE4] text-[#3D172D] shrink-0">
                      Avg {cls.averageScore}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#756873]">
                    <div className="flex-1 h-2 rounded-full bg-[#E8DDE4] overflow-hidden">
                      <div
                        className="h-full bg-[#FF319F] rounded-full"
                        style={{ width: `${cls.completionRate}%` }}
                      />
                    </div>
                    <span>
                      {cls.completedAssignments}/{cls.totalAssignments} done ({cls.completionRate}%)
                    </span>
                  </div>
                </div>
              ))}
              {!loading && (dashboard?.classProgress || []).length === 0 && (
                <p className="text-xs text-[#756873]">No classes created yet.</p>
              )}
            </div>
          </div>

          {/* Course Progress */}
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#3D172D]">Course Curriculum Progress</h3>
              <Link to="/teacher/courses" className="text-xs font-bold text-[#FF319F] hover:underline">
                Manage Courses →
              </Link>
            </div>

            <div className="space-y-3">
              {(dashboard?.courseProgress || []).map((course) => (
                <div key={course.id} className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#3D172D] truncate">{course.title}</p>
                      <p className="text-[11px] text-[#756873]">
                        {course.moduleCount} module(s) • {course.attemptCount} attempt(s)
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-white border border-[#E8DDE4] text-emerald-700 shrink-0">
                      Avg {course.averageScore}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#756873]">
                    <div className="flex-1 h-2 rounded-full bg-[#E8DDE4] overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${course.completionRate}%` }}
                      />
                    </div>
                    <span>{course.completionRate}% completion</span>
                  </div>
                </div>
              ))}
              {!loading && (dashboard?.courseProgress || []).length === 0 && (
                <p className="text-xs text-[#756873]">No courses published yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Learner Progress Table */}
        <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F5EFF2] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-[#3D172D]">Student / Learner Progress Summary</h3>
              <p className="text-xs text-[#756873]">
                Individual assignment completion and average quiz accuracy across the campus.
              </p>
            </div>
            <Link to="/admin/progress" className="text-xs font-bold text-[#FF319F] hover:underline">
              Filter & Export →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5EFF2] text-[#756873] uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Learner</th>
                  <th className="p-4">Enrolled Classes</th>
                  <th className="p-4">Assignments Done</th>
                  <th className="p-4">Quiz Attempts</th>
                  <th className="p-4 text-right">Avg Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFF2]">
                {(dashboard?.learnerProgress || []).map((l) => (
                  <tr key={l.id} className="hover:bg-[#FFF8F4]">
                    <td className="p-4">
                      <p className="font-bold text-[#3D172D]">{l.name}</p>
                      <p className="text-[11px] text-[#756873]">{l.email || l.username}</p>
                    </td>
                    <td className="p-4 font-semibold">{l.enrolledClassCount}</td>
                    <td className="p-4 font-semibold">
                      {l.completedCount} / {l.assignedCount}
                    </td>
                    <td className="p-4 font-semibold">{l.attemptCount}</td>
                    <td className="p-4 text-right font-mono font-black text-emerald-700">
                      {l.averageAccuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
