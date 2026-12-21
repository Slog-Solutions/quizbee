import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  GraduationCap,
  Clock,
  ArrowRight,
  BookOpen,
  Layers,
  Flame,
  Sparkles,
  CheckCircle2,
  ClipboardCheck,
  Radio,
} from 'lucide-react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import type {
  AssignmentItem,
  AttemptItem,
  ClassItem,
  Course,
  Resource,
  StudentProfile,
} from '../../types';

interface LearnDashboardResponse {
  profile: StudentProfile;
  classes: ClassItem[];
  assignments: AssignmentItem[];
  publishedResources: Resource[];
  courses: Course[];
  attempts: AttemptItem[];
}

export const LearnerHomePage: React.FC = () => {
  const { currentUser } = useQuizbee();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState<LearnDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [coachTopic, setCoachTopic] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachPlan, setCoachPlan] = useState<{
    headline: string;
    guidance: string;
    steps: string[];
  } | null>(null);

  const handleGetStudyPlan = async (topicOverride?: string) => {
    const targetTopic =
      (topicOverride ?? coachTopic).trim() ||
      pendingAssignments[0]?.resourceTitle ||
      courses[0]?.title ||
      'Upcoming Exam Review';
    setCoachLoading(true);
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        coach?: { headline: string; guidance: string; steps: string[] };
      }>('/api/ai/study-coach', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'study_plan',
          topic: targetTopic,
        }),
      });
      if (ok && data?.coach) {
        setCoachPlan(data.coach);
      }
    } finally {
      setCoachLoading(false);
    }
  };

  useEffect(() => {
    apiRequest<LearnDashboardResponse>('/api/learn/dashboard')
      .then((res) => {
        if (res.ok && res.data) {
          setDashboard(res.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const assignments = dashboard?.assignments || [];
  const courses = dashboard?.courses || [];
  const classes = dashboard?.classes || [];
  const publishedResources = dashboard?.publishedResources || [];
  const attempts = dashboard?.attempts || [];
  const profile = dashboard?.profile;

  const pendingAssignments = assignments.filter((a) => a.status !== 'completed');
  const completedCount = attempts.length || assignments.filter((a) => a.status === 'completed').length;
  const avgAccuracy = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + (a.accuracyPercent || 0), 0) / attempts.length)
    : 0;

  const handleJoinLive = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim().toUpperCase();
    if (cleaned) navigate(`/join/${cleaned}`);
  };

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8">
      {/* Greeting Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#3D172D] to-[#541D3E] text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FFC48A]">
              Student Learning Portal • {currentUser?.organizationName || 'Campus'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black">
              Welcome back, {currentUser?.name || 'Student'}!
            </h1>
            <p className="text-xs text-[#FFC48A]/90">
              You have <strong>{pendingAssignments.length}</strong> pending assignment(s) across{' '}
              <strong>{classes.length}</strong> enrolled class(es).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-center">
              <p className="text-[11px] font-bold text-[#FFC48A] flex items-center justify-center gap-1">
                <Flame className="w-3.5 h-3.5" /> Streak
              </p>
              <p className="text-lg font-black font-mono">{profile?.streakDays || 1}d</p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-center">
              <p className="text-[11px] font-bold text-[#FFC48A]">Completed</p>
              <p className="text-lg font-black font-mono">{completedCount}</p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-center">
              <p className="text-[11px] font-bold text-[#FFC48A]">Avg Score</p>
              <p className="text-lg font-black text-emerald-300 font-mono">{avgAccuracy}%</p>
            </div>
          </div>
        </div>

        {/* Quick Live Session Join */}
        <form onSubmit={handleJoinLive} className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFC48A]">
            <Radio className="w-4 h-4 text-[#FF319F]" />
            <span>Have a Live Quiz PIN?</span>
          </div>
          <input
            type="text"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter 6-digit PIN"
            maxLength={10}
            className="px-3.5 py-2 rounded-xl bg-white text-[#3D172D] text-xs font-mono font-bold uppercase focus:outline-none w-40"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#FF319F] hover:bg-[#ff4aa8] text-white text-xs font-black cursor-pointer"
          >
            Join Session
          </button>
          <Link
            to="/learn/classes"
            className="ml-auto px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
          >
            Join Class by Code →
          </Link>
        </form>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm font-bold text-[#756873]">Loading your dashboard...</div>
      ) : (
        <>
          {/* AI Study Coach for Learners */}
          <section className="bg-white rounded-3xl border border-[#E8DDE4] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-[#FF319F] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Study Coach</span>
                </p>
                <h2 className="text-base font-black text-[#3D172D]">
                  Build a Quick Active-Recall Study Plan
                </h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleGetStudyPlan();
                }}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2"
              >
                <input
                  type="text"
                  value={coachTopic}
                  onChange={(e) => setCoachTopic(e.target.value)}
                  placeholder={pendingAssignments[0]?.resourceTitle || 'Enter chapter or quiz topic...'}
                  className="px-3.5 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold text-[#3D172D] min-w-[200px]"
                />
                <button
                  type="submit"
                  disabled={coachLoading}
                  className="px-4 py-2 rounded-full bg-[#3D172D] hover:bg-[#561D3E] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                  <span>{coachLoading ? 'Coaching...' : 'Generate Plan'}</span>
                </button>
              </form>
            </div>

            {coachPlan && (
              <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] text-xs space-y-2">
                <p className="font-extrabold text-[#3D172D]">{coachPlan.headline}</p>
                <p className="text-[#756873] leading-relaxed">{coachPlan.guidance}</p>
                <ol className="list-decimal list-inside space-y-1 text-[#3D172D] font-semibold">
                  {coachPlan.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          {/* Section 1: Homework & Assignments */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-[#3D172D] uppercase tracking-wider flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-[#FF319F]" />
                <span>Assigned Quizzes &amp; Homework ({assignments.length})</span>
              </h2>
              <Link to="/learn/classes" className="text-xs font-bold text-[#FF319F] hover:underline">
                View by Class
              </Link>
            </div>

            {assignments.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 text-xs text-[#756873]">
                No homework assignments right now. Check out your enrolled courses or practice quizzes below!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignments.map((asgn) => (
                  <div
                    key={asgn.id}
                    className={`bg-white rounded-3xl border-2 p-5 shadow-xs flex flex-col justify-between space-y-3 ${
                      asgn.status === 'completed' ? 'border-emerald-200' : 'border-pink-200'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            asgn.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {asgn.status === 'completed'
                            ? `Completed • ${asgn.scorePercent}%`
                            : `Due ${new Date(asgn.dueDate).toLocaleDateString()}`}
                        </span>
                        <span className="text-[11px] font-bold text-[#756873]">
                          {asgn.className || asgn.resourceType}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#3D172D]">{asgn.resourceTitle}</h3>
                    </div>

                    <div className="pt-2 border-t border-[#F5EFF2] flex items-center justify-between">
                      <span className="text-xs text-[#756873] flex items-center gap-1">
                        {asgn.status === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-[#FF319F]" />
                        )}
                        <span>Min pass: {asgn.passingScorePercent ?? 70}%</span>
                      </span>

                      <button
                        onClick={() =>
                          navigate(
                            asgn.resourceType === 'flashcards'
                              ? `/learn/flashcards/${asgn.resourceId}`
                              : `/learn/activities/${asgn.resourceId}?assignmentId=${asgn.id}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold text-white bg-[#FF319F] hover:bg-[#E01C86] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{asgn.status === 'completed' ? 'Review' : 'Start Assignment'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Academic Courses */}
          <section className="space-y-4">
            <h2 className="text-base font-black text-[#3D172D] uppercase tracking-wider flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#FF319F]" />
              <span>Courses &amp; Learning Paths ({courses.length})</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.map((course) => {
                const pct = course.progressPercent ?? 0;
                const doneMods = course.completedModules ?? 0;
                return (
                  <div
                    key={course.id}
                    className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FFC48A]/40 text-[#3D172D]">
                          {doneMods} / {course.modules.length} Modules Passed
                        </span>
                        <span className="text-xs font-black text-[#FF319F]">{pct}% Complete</span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#3D172D]">{course.title}</h3>
                      <p className="text-xs text-[#756873] mt-1 line-clamp-2">{course.description}</p>
                    </div>

                    <div className="w-full h-2 rounded-full bg-[#F5EFF2] overflow-hidden">
                      <div
                        className="h-full bg-[#FF319F] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-[#756873] flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" />
                        {course.ownerName || 'Campus Faculty'}
                      </span>
                      <Link
                        to={`/learn/courses/${course.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold text-white bg-[#3D172D] hover:bg-[#280D1D]"
                      >
                        <span>Open Course</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Study Practice & Flashcards */}
          <section className="space-y-4">
            <h2 className="text-base font-black text-[#3D172D] uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF319F]" />
              <span>Practice Quizzes &amp; Flashcards ({publishedResources.length})</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {publishedResources.map((res) => (
                <div
                  key={res.id}
                  className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs flex flex-col justify-between space-y-3 hover:border-[#FF319F] transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F5EFF2] text-[#756873] uppercase">
                        {res.type.replace('_', ' ')}
                      </span>
                      <span className="text-[11px] text-[#756873]">{res.estimatedMinutes}m</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#3D172D] mt-2 line-clamp-1">{res.title}</h3>
                    <p className="text-[11px] text-[#756873] line-clamp-2 mt-1">{res.description}</p>
                  </div>

                  <div className="pt-2 border-t border-[#F5EFF2] flex items-center justify-between">
                    <span className="text-[11px] text-[#756873]">
                      {res.type === 'flashcards'
                        ? `${res.flashcards?.length || 0} cards`
                        : `${res.questions?.length || 0} items`}
                    </span>
                    <button
                      onClick={() =>
                        navigate(
                          res.type === 'flashcards'
                            ? `/learn/flashcards/${res.id}`
                            : `/learn/activities/${res.id}`
                        )
                      }
                      className="px-4 py-1.5 rounded-full text-xs font-extrabold bg-[#F5EFF2] hover:bg-[#FF319F] hover:text-white text-[#3D172D] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {res.type === 'flashcards' ? <Layers className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{res.type === 'flashcards' ? 'Study Cards' : 'Practice'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
