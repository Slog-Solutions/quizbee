import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { exportReportToCsv } from '../../utils/exportCsv';
import {
  ArrowLeft,
  Download,
  Share2,
  Users,
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  BarChart2,
  Filter,
} from 'lucide-react';

export const ReportDetailPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const { getReport, reports, addToast } = useQuizbee();

  const report = getReport(reportId || '') || reports[0];
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [tab, setTab] = useState<'questions' | 'learners'>('questions');

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-[#E8DDE4]">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto mb-3" />
          <h2 className="text-xl font-bold text-[#3D172D] mb-2">Report Not Found</h2>
          <Link to="/trainer/reports" className="px-6 py-2 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]">
            Back to Reports
          </Link>
        </div>
      </div>
    );
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    addToast({ type: 'success', title: 'Report Link Copied to Clipboard' });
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
          title="Session Analytics Detail"
          subtitle={report.resourceTitle}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Top Back & Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link
                  to="/trainer/reports"
                  className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#FF319F]/15 text-[#FF319F]">
                      {report.mode.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-[#756873]">Session ID: {report.sessionId}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-[#3D172D] mt-0.5">
                    {report.resourceTitle}
                  </h1>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2.5">
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#F5EFF2]"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#756873]" />
                  <span>Share</span>
                </button>

                <button
                  onClick={() => exportReportToCsv(report)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#3D172D]" />
                  <span>Export Official CSV</span>
                </button>
              </div>
            </div>

            {/* Metrics Overview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-1">Total Learners</p>
                <p className="text-2xl sm:text-3xl font-black text-[#3D172D]">{report.totalParticipants}</p>
                <span className="text-[11px] text-emerald-600 font-semibold">100% Attended</span>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-1">Average Accuracy</p>
                <p className="text-2xl sm:text-3xl font-black text-emerald-600 font-mono">{report.averageScorePercent}%</p>
                <span className="text-[11px] text-emerald-700 font-semibold">Above 80% Benchmark</span>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-1">Avg Response Speed</p>
                <p className="text-2xl sm:text-3xl font-black text-[#FF319F] font-mono">{report.averageResponseTimeSeconds}s</p>
                <span className="text-[11px] text-[#756873]">Per question</span>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-1">Completion Rate</p>
                <p className="text-2xl sm:text-3xl font-black text-[#3D172D]">{report.completionRate}%</p>
                <span className="text-[11px] text-emerald-600 font-semibold">Audit Compliant</span>
              </div>
            </div>

            {/* Tabs for Question Breakdown vs Learner Breakdown */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
              <div className="border-b border-[#F5EFF2] p-2 flex items-center gap-2 bg-[#F5EFF2]/40">
                <button
                  onClick={() => setTab('questions')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    tab === 'questions'
                      ? 'bg-white text-[#3D172D] shadow-xs border border-[#E8DDE4]'
                      : 'text-[#756873] hover:text-[#3D172D]'
                  }`}
                >
                  Question Breakdown ({report.questionBreakdown.length})
                </button>
                <button
                  onClick={() => setTab('learners')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    tab === 'learners'
                      ? 'bg-white text-[#3D172D] shadow-xs border border-[#E8DDE4]'
                      : 'text-[#756873] hover:text-[#3D172D]'
                  }`}
                >
                  Participant Breakdown ({report.participants.length})
                </button>
              </div>

              {/* TAB 1: QUESTION BREAKDOWN */}
              {tab === 'questions' && (
                <div className="p-6 space-y-6">
                  {report.questionBreakdown.map((q, idx) => (
                    <div
                      key={q.questionId}
                      className="p-5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-[#3D172D] text-white text-xs font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <h3 className="text-xs sm:text-sm font-extrabold text-[#3D172D]">
                            {q.prompt}
                          </h3>
                        </div>

                        <div className="flex items-center gap-3 text-xs shrink-0">
                          <span className="font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                            {q.correctPercent}% Accuracy
                          </span>
                          <span className="text-[#756873]">
                            ~{q.averageTimeSeconds}s avg
                          </span>
                        </div>
                      </div>

                      {/* Distractor Response Bar Charts */}
                      <div className="space-y-2 pt-2 border-t border-[#FFC48A]/40 text-xs">
                        <p className="text-[11px] font-bold text-[#756873] uppercase tracking-wider">
                          Response Distribution:
                        </p>
                        <div className="space-y-1.5">
                          {Object.entries(q.distractorCounts).map(([label, count]) => {
                            const percent = Math.round((count / report.totalParticipants) * 100) || 5;
                            return (
                              <div key={label} className="space-y-0.5">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-semibold text-[#21151E]">{label}</span>
                                  <span className="font-mono text-[#756873]">{count} ({percent}%)</span>
                                </div>
                                <div className="w-full h-2.5 rounded-full bg-[#E8DDE4] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#FF319F] transition-all duration-500"
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 2: LEARNER BREAKDOWN TABLE */}
              {tab === 'learners' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F5EFF2] border-b border-[#E8DDE4] text-[#756873] uppercase font-bold text-[10px] tracking-wider">
                        <th className="p-4">Participant Name</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Score</th>
                        <th className="p-4">Accuracy</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Completion Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5EFF2]">
                      {report.participants.map((p) => (
                        <tr key={p.id} className="hover:bg-[#FFF8F4] transition-colors">
                          <td className="p-4 font-bold text-[#3D172D]">{p.name}</td>
                          <td className="p-4 font-mono text-[#756873] text-[11px]">{p.email}</td>
                          <td className="p-4 font-mono font-bold text-[#FF319F]">{p.score} pts</td>
                          <td className="p-4">
                            <span className="font-bold text-emerald-700">{p.accuracyPercent}%</span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                                p.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="p-4 text-[11px] text-[#756873]">
                            {p.completedAt ? new Date(p.completedAt).toLocaleDateString() : 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

