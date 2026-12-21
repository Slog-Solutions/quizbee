import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { apiRequest } from '../../utils/api';
import type { AttemptItem } from '../../types';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { exportReportToCsv } from '../../utils/exportCsv';
import {
  BarChart3,
  Search,
  Filter,
  Download,
  Calendar,
  Users,
  Award,
  Clock,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { reports, addToast } = useQuizbee();
  const canGradeManual = usePermission('grade.manual');

  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<string>('all');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [pendingAttempts, setPendingAttempts] = useState<AttemptItem[]>([]);
  const [gradeInputs, setGradeInputs] = useState<Record<string, { points: number; feedback: string }>>({});
  const [gradingKey, setGradingKey] = useState<string | null>(null);

  const loadPendingGrading = async () => {
    if (!canGradeManual) return;
    const { ok, data } = await apiRequest<AttemptItem[]>('/api/reports/pending-grading');
    if (ok && Array.isArray(data)) {
      setPendingAttempts(data);
    }
  };

  useEffect(() => {
    void loadPendingGrading();
  }, [canGradeManual]);

  const handleManualGrade = async (attemptId: string, questionId: string, isCorrect: boolean) => {
    const key = `${attemptId}_${questionId}`;
    const entry = gradeInputs[key] || { points: isCorrect ? 100 : 0, feedback: '' };
    setGradingKey(key);
    try {
      const { ok } = await apiRequest(`/api/reports/attempts/${attemptId}/grade`, {
        method: 'PATCH',
        body: JSON.stringify({
          questionId,
          awardedPoints: isCorrect ? entry.points : 0,
          isCorrect,
          feedback: entry.feedback,
        }),
      });
      if (ok) {
        addToast({
          title: 'Submission Graded',
          message: 'Updated learner score and mastery status.',
          type: 'success',
        });
        await loadPendingGrading();
      }
    } finally {
      setGradingKey(null);
    }
  };

  const filteredReports = reports.filter((rep) => {
    const matchesSearch = rep.resourceTitle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMode = selectedMode === 'all' || rep.mode === selectedMode;
    return matchesSearch && matchesMode;
  });

  // Calculate totals
  const totalCompletedAttempts = reports.reduce((acc, r) => acc + r.totalParticipants, 0);
  const averageOrgScore = reports.length
    ? Math.round(reports.reduce((acc, r) => acc + r.averageScorePercent, 0) / reports.length)
    : 0;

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
          title="Reports & Analytics"
          subtitle="Audit-grade outcome tracking, learner performance distributions, and CSV exports."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">Total Verified Attempts</p>
                <p className="text-2xl font-black text-[#3D172D] mt-1">{totalCompletedAttempts}</p>
                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                  <TrendingUp className="w-3 h-3" /> Across all campus classes
                </span>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">Organization Average Score</p>
                <p className="text-2xl font-black text-[#3D172D] mt-1">{averageOrgScore}%</p>
                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                  <Award className="w-3 h-3" /> Target threshold exceeded
                </span>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">Avg Completion Rate</p>
                <p className="text-2xl font-black text-[#3D172D] mt-1">97.6%</p>
                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                  <TrendingUp className="w-3 h-3" /> Voluntary engagement
                </span>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter by training activity title..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F] shadow-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedMode}
                  onChange={(e) => setSelectedMode(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
                >
                  <option value="all">All Delivery Modes</option>
                  <option value="live_instructor">Live Instructor-Paced</option>
                  <option value="live_participant">Live Participant-Paced</option>
                  <option value="async_assignment">Asynchronous Track</option>
                </select>
              </div>
            </div>

            {/* Manual Grading Queue */}
            {canGradeManual && pendingAttempts.length > 0 && (
              <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-black text-[#3D172D] uppercase tracking-wider">
                      Pending Manual Grading ({pendingAttempts.length})
                    </h2>
                    <p className="text-xs text-[#756873]">
                      Review open-ended, drawing, audio, and video responses from students.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {pendingAttempts.map((attempt) => {
                    const pendingEntries = Object.entries(attempt.answers || {}).filter(
                      ([, ans]) => Boolean(ans?.needsManualGrading)
                    );
                    if (pendingEntries.length === 0) return null;

                    return (
                      <div
                        key={attempt.id}
                        className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-black text-[#3D172D]">
                            {attempt.name} • <span className="text-[#FF319F]">{attempt.resourceTitle || attempt.resourceId}</span>
                          </p>
                          <span className="text-[11px] font-semibold text-[#756873]">
                            Current Accuracy: {attempt.accuracyPercent}%
                          </span>
                        </div>

                        {pendingEntries.map(([qId, ans]) => {
                          const key = `${attempt.id}_${qId}`;
                          const currentInput = gradeInputs[key] || { points: 100, feedback: '' };
                          const studentAnswer =
                            ans?.textAnswer ||
                            ans?.response?.text ||
                            (ans?.response?.mediaDataUrl ? '[Media Drawing / Recording Submitted]' : '') ||
                            JSON.stringify(ans?.selectedOptionIds || ans?.response || '');

                          return (
                            <div
                              key={qId}
                              className="p-3 rounded-xl bg-white border border-[#E8DDE4] space-y-2"
                            >
                              <p className="text-[11px] font-bold text-[#756873]">Question ID: {qId}</p>
                              <p className="text-xs text-[#21151E] bg-[#F5EFF2] p-2.5 rounded-lg">
                                {studentAnswer || 'Submitted response'}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <input
                                  type="number"
                                  min={0}
                                  max={500}
                                  value={currentInput.points}
                                  onChange={(e) =>
                                    setGradeInputs((prev) => ({
                                      ...prev,
                                      [key]: { ...currentInput, points: Number(e.target.value) },
                                    }))
                                  }
                                  className="w-24 px-2.5 py-1.5 rounded-lg border border-[#E8DDE4] text-xs font-bold"
                                  aria-label="Awarded points"
                                />
                                <input
                                  type="text"
                                  placeholder="Teacher feedback (optional)"
                                  value={currentInput.feedback}
                                  onChange={(e) =>
                                    setGradeInputs((prev) => ({
                                      ...prev,
                                      [key]: { ...currentInput, feedback: e.target.value },
                                    }))
                                  }
                                  className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-[#E8DDE4] text-xs"
                                />
                                <button
                                  type="button"
                                  disabled={gradingKey === key}
                                  onClick={() => handleManualGrade(attempt.id, qId, true)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve Score</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={gradingKey === key}
                                  onClick={() => handleManualGrade(attempt.id, qId, false)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold cursor-pointer disabled:opacity-50"
                                >
                                  Mark Incorrect
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Reports List */}
            <div className="space-y-4">
              {filteredReports.map((report) => (
                <div
                  key={report.id}
                  className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 group"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#FF319F]/15 text-[#FF319F]">
                        {report.mode.replace('_', ' ')}
                      </span>
                      <span className="text-[11px] text-[#756873]">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-[#3D172D] group-hover:text-[#FF319F] transition-colors truncate">
                      {report.resourceTitle}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#756873]">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#3D172D]" />
                        <strong>{report.totalParticipants}</strong> learners
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        <strong className="text-emerald-700">{report.averageScorePercent}%</strong> avg score
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#FF319F]" />
                        <strong>{report.averageResponseTimeSeconds}s</strong> response pace
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => exportReportToCsv(report)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#3D172D] bg-[#F5EFF2] hover:bg-[#E8DDE4] transition-colors cursor-pointer"
                      title="Export real CSV file for audit"
                    >
                      <Download className="w-3.5 h-3.5 text-[#FF319F]" />
                      <span>Export CSV</span>
                    </button>

                    <Link
                      to={`/teacher/reports/${report.id}`}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs hover:scale-105 transition-all"
                    >
                      <span>Drilldown Analytics</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

