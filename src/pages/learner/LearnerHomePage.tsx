import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../../components/common/Logo';
import { apiRequest } from '../../utils/api';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Award,
  ShieldAlert,
  ArrowRight,
  Play,
  GraduationCap,
  Sparkles,
  Lock,
  User,
  History,
  Sliders,
  LogOut,
} from 'lucide-react';

interface LearnerAssignment {
  id: string;
  resourceId: string;
  resourceTitle: string;
  resourceType: string;
  dueDate: string;
  mandatory: boolean;
  status: string;
  scorePercent: number;
}

export const LearnerHomePage: React.FC = () => {
  const { currentUser, resources, courses, logout } = useQuizbee();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState<LearnerAssignment[]>([]);

  useEffect(() => {
    apiRequest<{ assignments: LearnerAssignment[] }>('/api/learn/dashboard')
      .then(({ ok, data }) => {
        if (ok && Array.isArray(data?.assignments)) {
          setAssignments(data.assignments);
        }
      })
      .catch(() => {});
  }, []);

  const mandatoryActivities = resources.filter((r) => r.complianceRequired && r.status === 'published');
  const optionalActivities = resources.filter((r) => !r.complianceRequired && r.status === 'published');
  const pendingCount = assignments.filter((a) => a.status !== 'completed').length || mandatoryActivities.length;

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between">
      {/* Learner Portal Header */}
      <header className="h-16 bg-white border-b border-[#E8DDE4] px-4 sm:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30">
        <div className="flex items-center gap-6">
          <Logo size="sm" />
          <nav className="hidden sm:flex items-center gap-1 text-xs font-bold text-[#756873]">
            <Link to="/learn" className="px-3 py-1.5 rounded-lg bg-[#FFF8F4] text-[#FF319F]">
              My Learning
            </Link>
            <Link to="/learn/history" className="px-3 py-1.5 rounded-lg hover:text-[#3D172D] hover:bg-[#F5EFF2]">
              Transcript & Badges
            </Link>
            <Link to="/learn/profile" className="px-3 py-1.5 rounded-lg hover:text-[#3D172D] hover:bg-[#F5EFF2]">
              Accessibility
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/join"
            className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#3D172D] text-white hover:bg-[#21151E]"
          >
            Enter PIN
          </Link>

          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-[#756873] hover:text-rose-600 hover:bg-rose-50 border border-[#E8DDE4] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Learner Hub */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-8">
        {/* Welcome Greeting Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#3D172D] to-[#541D3E] text-white p-6 sm:p-8 shadow-xl">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FFC48A]">
                Learner Workspace • {currentUser?.organizationName || 'Quizbee'}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black">
                Good afternoon, {currentUser?.name || 'Learner'}!
              </h1>
              <p className="text-xs text-[#FFC48A]/80">
                You have <strong>{pendingCount} pending learning {pendingCount === 1 ? 'activity' : 'activities'}</strong> assigned to your profile.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/20 text-center">
                <p className="text-xs font-bold text-[#FFC48A]">Completed</p>
                <p className="text-xl font-black text-white font-mono">14 / 16</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/20 text-center">
                <p className="text-xs font-bold text-[#FFC48A]">Knowledge Score</p>
                <p className="text-xl font-black text-emerald-400 font-mono">92%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Manager-Assigned & Mandatory Training */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <h2 className="text-base font-extrabold text-[#3D172D] uppercase tracking-wider">
                Assigned & Mandatory Activities ({assignments.length || mandatoryActivities.length})
              </h2>
            </div>
            <span className="text-xs text-[#756873]">Tracked Compliance</span>
          </div>

          {assignments.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignments.map((asgn) => (
                <div
                  key={asgn.id}
                  className={`bg-white rounded-3xl border-2 p-6 shadow-xs flex flex-col justify-between space-y-4 ${
                    asgn.status === 'completed' ? 'border-emerald-200' : 'border-rose-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          asgn.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {asgn.status === 'completed' ? `Completed (${asgn.scorePercent}%)` : `Due: ${asgn.dueDate}`}
                      </span>
                      <span className="text-[11px] font-bold uppercase text-[#756873]">{asgn.resourceType}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#3D172D]">{asgn.resourceTitle}</h3>
                  </div>

                  <div className="pt-3 border-t border-[#F5EFF2] flex items-center justify-between">
                    <span className="text-xs text-[#756873] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#FF319F]" />
                      {asgn.mandatory ? 'Mandatory Requirement' : 'Recommended'}
                    </span>

                    <button
                      onClick={() => navigate(`/learn/activities/${asgn.resourceId}?assignmentId=${asgn.id}`)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs hover:scale-105 transition-all cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{asgn.status === 'completed' ? 'Review Activity' : 'Start Assignment'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mandatoryActivities.map((act) => (
                <div
                  key={act.id}
                  className="bg-white rounded-3xl border-2 border-rose-200 p-6 shadow-xs flex flex-col justify-between space-y-4 relative overflow-hidden"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800">
                        Mandatory Compliance
                      </span>
                      <span className="text-xs font-bold text-emerald-700">Min {act.passingScorePercent}% to pass</span>
                    </div>

                    <h3 className="text-base font-extrabold text-[#3D172D]">{act.title}</h3>
                    <p className="text-xs text-[#756873] leading-relaxed">{act.description}</p>
                  </div>

                  <div className="pt-3 border-t border-[#F5EFF2] flex items-center justify-between">
                    <span className="text-xs text-[#756873] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#FF319F]" />
                      {act.estimatedMinutes} minutes
                    </span>

                    <button
                      onClick={() => navigate(`/learn/activities/${act.id}`)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs hover:scale-105 transition-all cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Launch Mandatory Sprint</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Enrolled Learning Pathways */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#FF319F]" />
              <h2 className="text-base font-extrabold text-[#3D172D] uppercase tracking-wider">
                Enrolled Curriculum Pathways
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map((course) => (
              <div
                key={course.id}
                className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FFC48A]/40 text-[#3D172D]">
                      {course.modules.length} Modules Curriculum
                    </span>
                    <span className="text-xs font-bold text-[#FF319F]">66% Completed</span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#3D172D]">{course.title}</h3>
                  <p className="text-xs text-[#756873] mt-1 line-clamp-2">{course.description}</p>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="w-full h-2 rounded-full bg-[#F5EFF2] overflow-hidden">
                    <div className="w-2/3 h-full bg-[#FF319F] rounded-full" />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-[#756873]">Next: Module 3</span>
                  <Link
                    to={`/learn/courses/${course.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
                  >
                    <span>Resume Course</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Skill Sprints & Self-Paced Practice */}
        <div className="space-y-4">
          <h2 className="text-base font-extrabold text-[#3D172D] uppercase tracking-wider">
            Self-Paced Skills & Knowledge Sprints
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {optionalActivities.map((act) => (
              <div
                key={act.id}
                className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs flex flex-col justify-between space-y-3 hover:border-[#FF319F] transition-all"
              >
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F5EFF2] text-[#756873] uppercase">
                    {act.type}
                  </span>
                  <h4 className="text-xs font-bold text-[#3D172D] mt-2 line-clamp-1">{act.title}</h4>
                  <p className="text-[11px] text-[#756873] line-clamp-2 mt-0.5">{act.description}</p>
                </div>

                <div className="pt-2 border-t border-[#F5EFF2] flex items-center justify-between">
                  <span className="text-[11px] text-[#756873]">{act.estimatedMinutes}m</span>
                  <button
                    onClick={() => navigate(`/learn/activities/${act.id}`)}
                    className="px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[#F5EFF2] hover:bg-[#FF319F] text-[#3D172D] transition-colors cursor-pointer"
                  >
                    Practice
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-[#756873] border-t border-[#E8DDE4]">
        <p>© {new Date().getFullYear()} Quizbee Enterprise Learning Hub. All results encrypted & verified.</p>
      </footer>
    </div>
  );
};

