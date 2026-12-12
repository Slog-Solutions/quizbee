import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { CreateModal } from '../../components/app/CreateModal';
import { AssignModal } from '../../components/app/AssignModal';
import { Resource } from '../../types';
import {
  Users,
  Award,
  TrendingUp,
  Radio,
  Sparkles,
  Plus,
  Play,
  ArrowRight,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  ChevronRight,
  BookOpen,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { currentUser, resources, reports, sessions, groups } = useQuizbee();
  const navigate = useNavigate();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [assigningResource, setAssigningResource] = useState<Resource | null>(null);

  // Computed metrics
  const totalEmployees = groups.reduce((acc, g) => acc + g.memberCount, 0) || 120;
  const totalActivities = resources.length;
  const recentReports = reports.slice(0, 3);
  const activeSessionsList = Object.values(sessions).filter((s) => s.status !== 'completed');

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      {/* Workspace Sidebar */}
      <div className="hidden md:block">
        <Sidebar openCreateModal={() => setCreateModalOpen(true)} />
      </div>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar
              onCloseMobile={() => setMobileSidebarOpen(false)}
              openCreateModal={() => setCreateModalOpen(true)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title={`Welcome back, ${currentUser?.name.split(' ')[0] || 'Trainer'}`}
          subtitle={`${currentUser?.organizationName || 'Quizbee'} • ${currentUser?.department || 'Enterprise Workspace'}`}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Top Hero Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#3D172D] via-[#4D1C39] to-[#2B1020] text-white p-6 sm:p-8 shadow-xl">
              <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF319F]/20 text-[#FFC48A] text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                    <span>Active Corporate Workspace</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    Deliver High-Impact Learning with Measurable Retention
                  </h1>
                  <p className="text-xs sm:text-sm text-[#FFC48A]/90 leading-relaxed">
                    Generate microlearning quizzes in 60s with AI Studio, run live competitions in meetings, or assign mandatory compliance tracks with audit trails.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => navigate('/trainer/ai-studio')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-105 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#3D172D]" />
                    <span>Launch AI Studio</span>
                  </button>

                  <button
                    onClick={() => setCreateModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Activity</span>
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Cards Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">Active Learners</p>
                  <p className="text-2xl font-black text-[#3D172D] mt-1">{totalEmployees}</p>
                  <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                    <TrendingUp className="w-3 h-3" /> +14% this month
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] text-[#FF319F]">
                  <Users className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">Avg Knowledge Score</p>
                  <p className="text-2xl font-black text-[#3D172D] mt-1">89.4%</p>
                  <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                    <TrendingUp className="w-3 h-3" /> 4.2x vs legacy LMS
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600">
                  <Award className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">Compliance On-Time</p>
                  <p className="text-2xl font-black text-[#3D172D] mt-1">96.8%</p>
                  <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                    <ShieldCheck className="w-3 h-3" /> Audit Certified
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-purple-600">
                  <ShieldCheck className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">Content Resources</p>
                  <p className="text-2xl font-black text-[#3D172D] mt-1">{totalActivities}</p>
                  <span className="text-[11px] font-semibold text-[#756873] mt-1 block">
                    {resources.filter((r) => r.status === 'published').length} published • 2 drafts
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F5EFF2] border border-[#E8DDE4] text-[#3D172D]">
                  <BookOpen className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Split Section: Active Delivery Sessions & Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Active Live Sessions & Quick Launch */}
              <div className="lg:col-span-2 space-y-6">
                {/* Active Sessions Card */}
                <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                      <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D]">
                        Active Delivery Sessions ({activeSessionsList.length})
                      </h3>
                    </div>
                    <Link
                      to="/trainer/sessions"
                      className="text-xs font-bold text-[#FF319F] hover:underline flex items-center gap-1"
                    >
                      <span>View All Sessions</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="space-y-3">
                    {activeSessionsList.map((sess) => (
                      <div
                        key={sess.id}
                        className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black uppercase bg-[#3D172D] text-white">
                              PIN: {sess.joinCode}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-100 text-rose-800">
                              {sess.mode.replace('_', ' ')}
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-extrabold text-[#3D172D]">
                            {sess.resourceTitle}
                          </h4>
                          <p className="text-[11px] text-[#756873]">
                            Host: {sess.hostName} • {Object.keys(sess.participants || {}).length} participants joined
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            to={`/host/${sess.joinCode}`}
                            className="px-4 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all flex items-center gap-1.5"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>Control Room</span>
                          </Link>
                          <a
                            href={`/join/${sess.joinCode}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-full text-xs font-bold bg-white border border-[#E8DDE4] text-[#756873] hover:text-[#3D172D]"
                            title="Join as a learner in a new tab"
                          >
                            Join Tab ↗
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Content Library Quick Access */}
                <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D]">
                      Featured Training Resources
                    </h3>
                    <Link
                      to="/trainer/library"
                      className="text-xs font-bold text-[#FF319F] hover:underline flex items-center gap-1"
                    >
                      <span>Explore Library ({resources.length})</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {resources.slice(0, 4).map((res) => (
                      <div
                        key={res.id}
                        className="p-4 rounded-2xl border border-[#E8DDE4] hover:border-[#FF319F] bg-white transition-all flex flex-col justify-between space-y-3"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F5EFF2] text-[#756873] uppercase">
                              {res.type}
                            </span>
                            <span className="text-[10px] text-[#756873]">{res.estimatedMinutes} mins</span>
                          </div>
                          <h4 className="text-xs font-bold text-[#3D172D] line-clamp-1">{res.title}</h4>
                          <p className="text-[11px] text-[#756873] line-clamp-2 mt-0.5">{res.description}</p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#F5EFF2]">
                          <button
                            onClick={() => navigate(`/trainer/editor/${res.id}`)}
                            className="text-[11px] font-bold text-[#756873] hover:text-[#3D172D] cursor-pointer"
                          >
                            Edit Studio
                          </button>
                          <button
                            onClick={() => setAssigningResource(res)}
                            className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-[#FF319F] text-[#3D172D] hover:bg-[#ff4aa8] cursor-pointer"
                          >
                            Assign / Host
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Col: Recent Performance Reports & Quick Shortcuts */}
              <div className="space-y-6">
                {/* Recent Analytics Card */}
                <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3D172D]">
                      Recent Outcomes
                    </h3>
                    <Link to="/trainer/reports" className="text-xs font-bold text-[#FF319F] hover:underline">
                      All Reports
                    </Link>
                  </div>

                  <div className="space-y-3">
                    {recentReports.map((rep) => (
                      <Link
                        key={rep.id}
                        to={`/trainer/reports/${rep.id}`}
                        className="block p-3.5 rounded-2xl bg-[#F5EFF2] hover:bg-[#FFF8F4] border border-[#E8DDE4] transition-all group"
                      >
                        <p className="text-xs font-bold text-[#3D172D] group-hover:text-[#FF319F] truncate">
                          {rep.resourceTitle}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#756873] mt-2">
                          <span>{rep.totalParticipants} participants</span>
                          <span className="font-bold text-emerald-600">{rep.averageScorePercent}% score</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Trainer Roleplay Studio Shortcut */}
                <div className="p-6 rounded-3xl bg-gradient-to-tr from-[#FFC48A]/40 to-[#FFF8F4] border border-[#FFC48A] space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🤖</span>
                    <h3 className="text-xs font-extrabold text-[#3D172D] uppercase tracking-wider">
                      AI Roleplay Authoring
                    </h3>
                  </div>
                  <p className="text-xs text-[#756873] leading-relaxed">
                    Launch interactive AI sales, negotiation, and compliance coaching scenarios for your cohorts.
                  </p>
                  <Link
                    to="/trainer/roleplay"
                    className="inline-flex items-center justify-center w-full py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-white border border-[#3D172D] hover:bg-[#3D172D] hover:text-white transition-all shadow-xs"
                  >
                    <span>Open Roleplay Studio</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Creation Modal */}
      <CreateModal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} />

      {/* Delivery Assignment Modal */}
      {assigningResource && (
        <AssignModal
          isOpen={Boolean(assigningResource)}
          onClose={() => setAssigningResource(null)}
          resource={assigningResource}
        />
      )}
    </div>
  );
};

