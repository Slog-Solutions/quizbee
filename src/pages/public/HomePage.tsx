import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { PricingSection } from '../../components/common/PricingSection';
import { useQuizbee } from '../../context/QuizbeeContext';
import type { PlanDefinition } from '../../../shared/plans';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Play,
  CheckCircle2,
  Check,
  ChevronDown,
  HelpCircle,
  BookOpen,
  Layers,
  Star,
  GraduationCap,
  KeyRound,
  Lock,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, isAuthenticated, subscription, isPlanExhausted } = useQuizbee();
  const [activePlatformTab, setActivePlatformTab] = useState<
    'ai' | 'assessment' | 'lesson' | 'courses' | 'analytics'
  >('ai');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [heroChoice, setHeroChoice] = useState<string>('B');
  const [pinInput, setPinInput] = useState('');

  const handleQuickPin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim().toUpperCase();
    navigate(cleaned ? `/join/${cleaned}` : '/join');
  };

  const handleSelectPlan = (plan: PlanDefinition) => {
    if (isAuthenticated && currentUser && currentUser.role !== 'learner') {
      const basePath = currentUser.role === 'admin' ? '/admin/billing' : '/teacher/billing';
      navigate(plan.isFree ? basePath : `${basePath}?plan=${plan.id}`);
      return;
    }
    navigate(`/signup?plan=${plan.id}`);
  };

  const heroOptions = [
    { id: 'A', text: 'A: Ribosome', correct: false },
    { id: 'B', text: 'B: Mitochondria', correct: true },
    { id: 'C', text: 'C: Golgi Body', correct: false },
    { id: 'D', text: 'D: Lysosome', correct: false },
  ];

  const selectedHeroObj = heroOptions.find((o) => o.id === heroChoice);

  const faqs = [
    {
      q: 'How do Admins manage Teacher permissions and school/college oversight?',
      a: 'From the Admin Portal, Administrators monitor class and course completion metrics in real time, review pending teacher signups, and toggle granular permissions per instructor — including creating quizzes, managing courses, assigning homework, hosting live sessions, and using AI Studio.',
    },
    {
      q: 'What question types and learning formats can Teachers create?',
      a: 'Quizbee supports 21 interactive question types (multiple choice, multi-select, math equations, ordering, matching, categorization, diagram labeling, drawing, audio/video responses, open-ended essays) alongside guided lessons, slide presentations, digital worksheets, and flip-card flashcard decks.',
    },
    {
      q: 'How do Students join classes and complete sequential courses?',
      a: 'Students can join any class using a 6-character join code (like BIO101 or CS201) — including username-only onboarding for younger learners. In structured courses, modules unlock automatically once a student passes each prerequisite mastery threshold.',
    },
    {
      q: 'Can students join live classroom quizzes on their phones without installing an app?',
      a: 'Yes! Teachers launch a Live Session PIN (such as QUIZ88 or BEE42), and students join in seconds from any mobile browser, tablet, or laptop with real-time leaderboards and server-verified scoring.',
    },
    {
      q: 'What accessibility accommodations are built in for learners?',
      a: 'Students can enable dyslexia-friendly typography, text scaling up to 130%, high-contrast mode, focus mode, browser read-aloud speech synthesis, and extended timer multipliers (1.5x or 2.0x) synced across sessions.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F4] text-[#21151E] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-24 sm:space-y-28">
        {/* ============================================================ */}
        {/* HERO SECTION */}
        {/* ============================================================ */}
        <section className="relative pt-10 pb-14 sm:pt-16 sm:pb-20 overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[420px] bg-gradient-to-tr from-[#FF319F]/18 via-[#FFC48A]/25 to-transparent blur-3xl pointer-events-none -z-10" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Column: Headline, CTAs & Quick PIN */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#3D172D] text-white text-xs font-bold shadow-md shadow-[#3D172D]/15">
                  <span className="w-2 h-2 rounded-full bg-[#FF319F] animate-pulse" />
                  <span className="text-[#FFC48A]">Built for Schools &amp; Colleges</span>
                  <span className="text-white/40">|</span>
                  <span className="text-white">Admin • Teacher • Learner</span>
                </div>

                <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-black text-[#3D172D] tracking-tight leading-[1.03]">
                  Turn every class into{' '}
                  <span className="text-[#FF319F] relative inline-block">
                    active mastery
                    <svg
                      className="absolute -bottom-2 left-0 w-full h-3 text-[#FFC48A]"
                      viewBox="0 0 100 12"
                      preserveAspectRatio="none"
                    >
                      <path d="M0,8 Q50,0 100,8" stroke="currentColor" strokeWidth="4" fill="none" />
                    </svg>
                  </span>
                  .
                </h1>

                <p className="text-base sm:text-xl text-[#756873] max-w-2xl mx-auto lg:mx-0 leading-relaxed font-medium">
                  AI-assisted 21-type quizzes, multi-module courses, class homework assignments,
                  manual grading, and live classroom sessions — governed cleanly across three dedicated portals.
                </p>

                {/* Primary CTAs */}
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
                  <Link
                    to="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-sm font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-lg shadow-[#FF319F]/30 hover:scale-105 transition-all"
                  >
                    <span>Explore Demo Portals</span>
                    <ArrowRight className="w-4 h-4 text-[#3D172D]" />
                  </Link>

                  <Link
                    to="/signup"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full text-sm font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#F5EFF2] hover:border-[#3D172D] transition-all"
                  >
                    <GraduationCap className="w-4 h-4 text-[#FF319F]" />
                    <span>Create Student / Teacher Account</span>
                  </Link>

                  <Link
                    to="/join/QUIZ88"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full text-xs font-bold text-[#756873] hover:text-[#3D172D]"
                  >
                    <Play className="w-3.5 h-3.5 text-[#FF319F] fill-current" />
                    <span>Live PIN</span>
                    <span className="font-mono text-[#3D172D] font-extrabold bg-[#FFC48A]/50 px-2 py-0.5 rounded-md">
                      QUIZ88
                    </span>
                  </Link>
                </div>

                {/* Inline Live PIN + Join Class Bar */}
                <form
                  onSubmit={handleQuickPin}
                  className="max-w-lg mx-auto lg:mx-0 p-2 rounded-2xl bg-white border border-[#E8DDE4] shadow-sm flex flex-wrap sm:flex-nowrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Have a Live Quiz PIN? (Try QUIZ88 or BEE42)"
                    maxLength={12}
                    className="flex-1 min-w-[180px] px-3.5 py-2 text-xs font-mono font-bold uppercase text-[#3D172D] placeholder:font-sans placeholder:normal-case placeholder:font-medium placeholder:text-[#756873] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#3D172D] hover:bg-[#280D1D] text-white text-xs font-black cursor-pointer shrink-0"
                  >
                    Join Live Quiz
                  </button>
                  <Link
                    to="/join/class"
                    className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1 shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Join Class</span>
                  </Link>
                </form>

                {/* Social Proof Rating */}
                <div className="flex items-center justify-center lg:justify-start gap-4 pt-1 text-xs text-[#756873]">
                  <div className="flex items-center gap-1 text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span>
                    <strong>4.9/5</strong> rated by teachers, deans, and university instructors
                  </span>
                </div>
              </div>

              {/* Right Column: Interactive Clickable Classroom Browser Mockup */}
              <div className="lg:col-span-5 relative">
                <div className="relative rounded-3xl bg-white border border-[#E8DDE4] shadow-2xl overflow-hidden p-2">
                  {/* Browser Frame Header */}
                  <div className="h-9 px-4 bg-[#F5EFF2] rounded-t-2xl flex items-center justify-between border-b border-[#E8DDE4]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-[#756873]">
                      quizbee.campus/live/QUIZ88
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700">Interactive</span>
                  </div>

                  {/* Interactive Question Canvas */}
                  <div className="p-5 sm:p-6 bg-[#3D172D] text-white rounded-b-2xl space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-500/30 text-rose-200 font-bold uppercase text-[10px] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                        Live Classroom Quiz
                      </span>
                      <span className="text-[#FFC48A] font-mono font-bold">BIO101 • Q3/5</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-center">
                      <h4 className="text-xs sm:text-sm font-extrabold text-white">
                        Which organelle produces most of the cell&apos;s ATP during cellular respiration?
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {heroOptions.map((opt) => {
                        const selected = heroChoice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setHeroChoice(opt.id)}
                            className={`p-3 rounded-xl border text-[11px] font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                              selected && opt.correct
                                ? 'bg-emerald-800/85 border-2 border-emerald-400 ring-2 ring-emerald-400/40 text-white'
                                : selected && !opt.correct
                                ? 'bg-rose-800/75 border-2 border-rose-400 text-white'
                                : 'bg-white/10 border-white/20 hover:bg-white/15 text-white/90'
                            }`}
                          >
                            <span>{opt.text}</span>
                            {selected && opt.correct && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Leaderboard Feedback Strip */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/10 border border-white/20 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🦉</span>
                        <div>
                          <p className="text-[11px] font-bold text-white">Alex Rivera • Student</p>
                          <p className="text-[10px] text-[#FFC48A]">
                            {selectedHeroObj?.correct
                              ? 'Correct! Tap another option to test'
                              : 'Try selecting option B!'}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-[#FF319F] text-sm">
                        {selectedHeroObj?.correct ? '+100 pts' : '0 pts'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Floating Badges */}
                <div className="hidden sm:flex absolute -bottom-6 -left-6 bg-white rounded-2xl border border-[#E8DDE4] p-3.5 shadow-xl items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    ⚡
                  </div>
                  <div>
                    <p className="text-xs font-black text-[#3D172D]">AI Syllabus Ingestion</p>
                    <p className="text-[11px] text-[#756873]">Lecture notes → Quiz in 45s</p>
                  </div>
                </div>

                <div className="hidden sm:flex absolute -top-4 -right-3 bg-white rounded-2xl border border-rose-200 px-3.5 py-2 shadow-lg items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-rose-600" />
                  <span className="text-[11px] font-black text-[#3D172D]">Admin-Approved Teacher Rights</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* CAMPUS STRIP & KPI METRICS */}
        {/* ============================================================ */}
        <section className="border-y border-[#E8DDE4] bg-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <p className="text-center text-xs font-bold uppercase tracking-widest text-[#756873]">
              Designed for Modern Schools, Colleges &amp; University Departments
            </p>

            <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-80">
              {[
                'Oakridge College',
                'Westlake Science High',
                'Northview Polytechnic',
                'Riverdale Prep',
                'Beacon STEM Institute',
                'Summit University',
              ].map((school) => (
                <span
                  key={school}
                  className="text-base sm:text-lg font-black tracking-tighter text-[#3D172D] hover:text-[#FF319F] transition-colors"
                >
                  {school}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-[#F5EFF2] text-center">
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#FF319F] font-mono">21 Types</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Interactive Question Formats</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#3D172D] font-mono">3 Roles</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Admin, Teacher &amp; Learner</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#FF319F] font-mono">80%</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Prep Time Saved via AI Studio</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#3D172D] font-mono">100%</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Server-Graded Answer Security</p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* INTERACTIVE PLATFORM SHOWCASE TABS */}
        {/* ============================================================ */}
        <section id="workspace" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="px-3.5 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              One Complete Campus Studio
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight">
              Everything teachers &amp; students need in one place.
            </h2>
            <p className="text-sm sm:text-base text-[#756873]">
              Create assessments, flip-card study decks, structured courses, and graded homework without juggling five separate apps.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-2">
            {[
              { id: 'ai', label: 'AI Quiz Studio', icon: <Sparkles className="w-4 h-4" /> },
              { id: 'assessment', label: '21 Question Types', icon: <HelpCircle className="w-4 h-4" /> },
              { id: 'lesson', label: 'Lessons & Flashcards', icon: <BookOpen className="w-4 h-4" /> },
              { id: 'courses', label: 'Courses & Unlocks', icon: <Layers className="w-4 h-4" /> },
              { id: 'analytics', label: 'Grading & Analytics', icon: <TrendingUp className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActivePlatformTab(tab.id as typeof activePlatformTab)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold transition-all cursor-pointer shrink-0 ${
                  activePlatformTab === tab.id
                    ? 'bg-[#3D172D] text-white shadow-md'
                    : 'bg-white text-[#756873] border border-[#E8DDE4] hover:bg-[#F5EFF2]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-xl grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              {activePlatformTab === 'ai' && (
                <>
                  <span className="text-xs font-extrabold text-[#FF319F] uppercase tracking-wider">
                    Rapid Faculty Authoring
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">
                    Turn lecture notes &amp; chapters into quizzes in seconds
                  </h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Paste syllabus topics, upload PDFs/slides, or link study articles. Quizbee drafts
                    multiple-choice, multi-select, and conceptual review items ready to edit and assign.
                  </p>
                  <ul className="space-y-2 text-xs font-bold text-[#3D172D] pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" /> Gated by Admin-granted `canUseAiStudio` permission
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" /> Regenerate individual questions &amp; explanations before publishing
                    </li>
                  </ul>
                  <Link
                    to="/teacher/ai"
                    className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2"
                  >
                    <span>Open AI Quiz Studio</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'assessment' && (
                <>
                  <span className="text-xs font-extrabold text-emerald-600 uppercase tracking-wider">
                    Rich Academic Rigor
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">
                    21 interactive question formats with server-verified grading
                  </h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Go beyond A/B/C/D! Mix math equations, ordering, categorization, fill-in-the-blank,
                    graph plotting, drawing canvases, and open responses — with answer keys stripped from student clients.
                  </p>
                  <ul className="space-y-2 text-xs font-bold text-[#3D172D] pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" /> Auto-graded objective questions + manual rubric review
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600" /> Full support for student extra-time and read-aloud accommodations
                    </li>
                  </ul>
                  <Link
                    to="/teacher/library"
                    className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2"
                  >
                    <span>Explore Quiz Editor &amp; Library</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'lesson' && (
                <>
                  <span className="text-xs font-extrabold text-indigo-600 uppercase tracking-wider">
                    Guided Teaching &amp; Revision
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">
                    Interactive slide lessons &amp; flip-card flashcard decks
                  </h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Combine instructional teaching slides with mid-lesson knowledge checks, or publish
                    flashcard decks students can flip and mark as mastered on any device.
                  </p>
                  <Link
                    to="/learn"
                    className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2"
                  >
                    <span>Preview Student Hub</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'courses' && (
                <>
                  <span className="text-xs font-extrabold text-purple-600 uppercase tracking-wider">
                    Structured Syllabi
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">
                    Multi-module courses with score-gated progression
                  </h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Sequence weekly quizzes, lessons, and worksheets into a unified course pathway. Next
                    modules unlock automatically based on each student&apos;s real verified attempt scores.
                  </p>
                  <Link
                    to="/teacher/courses"
                    className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2"
                  >
                    <span>View Course Builder</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'analytics' && (
                <>
                  <span className="text-xs font-extrabold text-amber-600 uppercase tracking-wider">
                    Campus &amp; Class Outcomes
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">
                    Manual open-response grading, CSV reports &amp; Admin dashboards
                  </h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Spot struggling concepts with question distractor breakdowns, grade essays or drawings
                    inline, and let Administrators track completion across every class and course.
                  </p>
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2"
                  >
                    <span>See Admin Analytics &amp; Rights</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}
            </div>

            {/* Rich Tab Visual Preview Card */}
            <div className="p-6 rounded-3xl bg-[#FFF8F4] border border-[#E8DDE4] shadow-inner">
              {activePlatformTab === 'ai' && (
                <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#3D172D]">AI Question Generator</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px]">
                      Ready
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5EFF2] text-xs font-semibold text-[#3D172D]">
                    Prompt: &ldquo;Cellular Respiration, ATP Synthesis &amp; Glycolysis (Grade 11)&rdquo;
                  </div>
                  <div className="space-y-2 text-[11px]">
                    <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50 font-bold text-emerald-900">
                      ✓ Generated Q1 (Multiple Choice) + Explanation
                    </div>
                    <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50 font-bold text-emerald-900">
                      ✓ Generated Q2 (Matching Stages to Locations)
                    </div>
                  </div>
                </div>
              )}

              {activePlatformTab === 'assessment' && (
                <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#3D172D]">21 Question Format Registry</span>
                    <span className="text-[#FF319F] font-mono">Server-Graded</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-bold text-center">
                    {[
                      'Multiple Choice',
                      'Math Equation',
                      'Reorder Steps',
                      'Drag & Drop',
                      'Diagram Label',
                      'Categorize',
                      'Fill in Blank',
                      'Draw Canvas',
                      'Open Essay',
                    ].map((tag) => (
                      <div key={tag} className="p-2 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] text-[#3D172D]">
                        {tag}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activePlatformTab === 'lesson' && (
                <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#3D172D]">Flashcards &amp; Slide Mode</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                      Self-Paced
                    </span>
                  </div>
                  <div className="p-6 rounded-2xl bg-[#3D172D] text-white text-center space-y-1.5">
                    <p className="text-[10px] font-bold uppercase text-[#FFC48A]">Term Card 1 of 12</p>
                    <p className="text-base font-black">Big-O Notation O(log n)</p>
                    <p className="text-[11px] text-white/75">Halving search space at each step (Binary Search)</p>
                  </div>
                </div>
              )}

              {activePlatformTab === 'courses' && (
                <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#3D172D]">AP Biology Pathway</span>
                    <span className="text-emerald-700">Dynamic Unlocks</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <span className="font-bold text-emerald-950">1. Cell Membrane Transport</span>
                      <span className="font-mono font-black text-emerald-700">Passed 92%</span>
                    </div>
                    <div className="p-3 rounded-xl bg-pink-50 border-2 border-[#FF319F] flex items-center justify-between">
                      <span className="font-bold text-[#3D172D]">2. Cellular Respiration Lab</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FF319F] text-white text-[10px] font-black">
                        Unlocked
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5EFF2] border border-[#E8DDE4] flex items-center justify-between opacity-75">
                      <span className="font-semibold text-[#756873]">3. Genetics Final Check</span>
                      <span className="flex items-center gap-1 text-[11px] text-[#756873]">
                        <Lock className="w-3 h-3" /> Requires ≥75%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activePlatformTab === 'analytics' && (
                <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#3D172D]">Admin Campus Insights</span>
                    <span className="text-[#FF319F] font-mono">Live MongoDB</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4]">
                      <p className="text-xl font-black text-[#3D172D]">91%</p>
                      <p className="text-[10px] font-bold text-[#756873]">BIO101 Mastery Avg</p>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                      <p className="text-xl font-black text-emerald-700">Active</p>
                      <p className="text-[10px] font-bold text-emerald-800">Teacher Quiz Rights</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* CLASSROOM USE CASES GRID */}
        {/* ============================================================ */}
        <section id="use-cases" className="bg-white py-20 border-y border-[#E8DDE4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center space-y-3 max-w-3xl mx-auto">
              <span className="px-3.5 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FFC48A]/40 text-[#3D172D]">
                School &amp; College Workflows
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight">
                Built for every classroom &amp; campus moment.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  title: 'Live Classroom Quizzes',
                  desc: 'Run fast-paced live check-ins during lectures with a 6-character PIN, live leaderboard, and instant answer reveal.',
                  link: '/join/QUIZ88',
                  cta: 'Try Live Room',
                  tag: 'Real-Time Socket.IO',
                },
                {
                  title: 'Class Homework & Due Dates',
                  desc: 'Organize classes with join codes (BIO101, CS201), assign quizzes to specific sections, and track overdue work.',
                  link: '/teacher/assignments',
                  cta: 'See Assignments',
                  tag: 'Class Scoped',
                },
                {
                  title: 'Structured Course Pathways',
                  desc: 'Bundle lessons, flashcards, and unit exams into sequential courses with automatic score gates.',
                  link: '/teacher/courses',
                  cta: 'Build a Course',
                  tag: 'Progressive Unlocks',
                },
                {
                  title: 'Admin Teacher Authorization',
                  desc: 'Approve newly registered teachers and decide exactly who can author quizzes, courses, assignments, or AI content.',
                  link: '/admin/members',
                  cta: 'Manage Rights',
                  tag: 'Role Governance',
                },
                {
                  title: 'Manual Essay & Sketch Grading',
                  desc: 'Automatically flag open-ended, drawing, audio, and video answers for inline teacher scoring and feedback.',
                  link: '/teacher/reports',
                  cta: 'Review Grading',
                  tag: 'Rubric Scoring',
                },
                {
                  title: 'Inclusive Accommodations',
                  desc: 'Empower students with read-aloud audio, dyslexia-friendly fonts, reduced choices, and 1.5x–2.0x extended time.',
                  link: '/learn/profile',
                  cta: 'Accessibility Profile',
                  tag: 'Student First',
                },
              ].map((card) => (
                <Link
                  key={card.title}
                  to={card.link}
                  className="p-8 rounded-3xl bg-[#FFF8F4] border border-[#E8DDE4] hover:border-[#FF319F] hover:shadow-xl transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-white border border-[#E8DDE4] text-[#3D172D]">
                      {card.tag}
                    </span>
                    <h3 className="text-lg font-black text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">{card.desc}</p>
                  </div>

                  <div className="pt-6 flex items-center gap-1.5 text-xs font-extrabold text-[#FF319F] group-hover:translate-x-1 transition-transform">
                    <span>{card.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* THREE DEDICATED PORTALS SECTION */}
        {/* ============================================================ */}
        <section id="portals" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="px-3.5 py-1 rounded-full text-xs font-extrabold uppercase bg-[#3D172D] text-white">
              Three Focused Portals
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#3D172D]">
              Clear separation for Admins, Teachers &amp; Learners.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Admin Portal */}
            <div className="p-8 rounded-3xl bg-white border-2 border-rose-200 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-700">
                    /admin Portal
                  </span>
                  <h3 className="text-lg font-black text-[#3D172D]">For School &amp; College Admins</h3>
                </div>
                <p className="text-xs text-[#756873] leading-relaxed">
                  Full visibility across campus progress plus granular control over which faculty members can create quizzes, courses, or host live games.
                </p>
                <ul className="text-xs text-[#3D172D] space-y-2 font-semibold pt-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" /> Approve pending teacher signups
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" /> Toggle quiz-making &amp; AI rights
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" /> Track class/course progress &amp; audit logs
                  </li>
                </ul>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-rose-700 hover:underline"
              >
                <span>Sign In as Admin (admin@quizbee.com)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Teacher Studio */}
            <div className="p-8 rounded-3xl bg-white border-2 border-emerald-200 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                    /teacher Portal
                  </span>
                  <h3 className="text-lg font-black text-[#3D172D]">For Teachers &amp; Faculty</h3>
                </div>
                <p className="text-xs text-[#756873] leading-relaxed">
                  Author 21-type quizzes, build multi-module courses, manage class rosters with 6-char codes, assign homework, and grade submissions.
                </p>
                <ul className="text-xs text-[#3D172D] space-y-2 font-semibold pt-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Quizzes, lessons, flashcards &amp; courses
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Live Host control room &amp; CSV reports
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Inline manual grading for essays/drawings
                  </li>
                </ul>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 hover:underline"
              >
                <span>Sign In as Teacher (teacher@quizbee.com)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Learner Hub */}
            <div className="p-8 rounded-3xl bg-white border-2 border-sky-200 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-700">
                    /learn Portal
                  </span>
                  <h3 className="text-lg font-black text-[#3D172D]">For Students &amp; Learners</h3>
                </div>
                <p className="text-xs text-[#756873] leading-relaxed">
                  Join classes by code, view upcoming assignments, unlock course modules step-by-step, flip flashcards, and customize accessibility tools.
                </p>
                <ul className="text-xs text-[#3D172D] space-y-2 font-semibold pt-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" /> Join classes &amp; live sessions in seconds
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" /> Real course progress &amp; grade history
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" /> Dyslexia font, TTS audio &amp; extended timers
                  </li>
                </ul>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-700 hover:underline"
              >
                <span>Sign In as Student (learner@quizbee.com)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* PRICING MODULE (FREE ₹0 + ₹999 / ₹2,499 / ₹4,999 RAZORPAY)   */}
        {/* ============================================================ */}
        <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PricingSection
            currentPlanId={isAuthenticated && currentUser?.role !== 'learner' ? subscription?.planId : undefined}
            isExhausted={isAuthenticated && currentUser?.role !== 'learner' ? isPlanExhausted : false}
            hasUsedFreePlan={Boolean(currentUser?.hasUsedFreePlan || subscription?.freePlanClaimed)}
            onSelectPlan={handleSelectPlan}
          />
        </section>

        {/* ============================================================ */}
        {/* DARK COCOA CAMPUS SPOTLIGHTS */}
        {/* ============================================================ */}
        <section className="bg-[#3D172D] text-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FFC48A]">
                Campus Results
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white">
                Built to keep students engaged and teachers in control.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[
                {
                  school: 'Oakridge College & High School',
                  track: 'Biology & Computer Science',
                  stat1: '94%',
                  label1: 'Assignment Completion',
                  stat2: '4.1x',
                  label2: 'Practice Participation',
                  stat3: '45s',
                  label3: 'Avg Quiz Prep',
                  quote:
                    'Approving teachers and granting quiz-making rights from one Admin screen keeps academic quality high while saving instructors hours each week.',
                  author: 'Dr. Sarah Jenkins, Dean of Academics',
                },
                {
                  school: 'Westlake STEM Academy',
                  track: 'Undergraduate & Honors Courses',
                  stat1: '21',
                  label1: 'Question Types',
                  stat2: '97%',
                  label2: 'Course Pass Rate',
                  stat3: '100%',
                  label3: 'Accommodations Support',
                  quote:
                    'Students love seeing course modules unlock as soon as they pass a milestone, and extended time or read-aloud modes work seamlessly on any browser.',
                  author: 'Prof. Sarah Lin, Faculty Lead',
                },
              ].map((story) => (
                <div
                  key={story.school}
                  className="bg-white/5 rounded-3xl border border-white/10 p-8 space-y-6 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-[#FFC48A]">{story.school}</span>
                      <span className="text-xs text-white/60">{story.track}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 py-4 border-y border-white/10 text-center">
                      <div>
                        <p className="text-2xl font-black text-[#FF319F] font-mono">{story.stat1}</p>
                        <p className="text-[10px] text-white/70">{story.label1}</p>
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white font-mono">{story.stat2}</p>
                        <p className="text-[10px] text-white/70">{story.label2}</p>
                      </div>
                      <div>
                        <p className="text-2xl font-black text-[#FFC48A] font-mono">{story.stat3}</p>
                        <p className="text-[10px] text-white/70">{story.label3}</p>
                      </div>
                    </div>

                    <p className="text-sm text-white/90 italic leading-relaxed">
                      &ldquo;{story.quote}&rdquo;
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    <span className="text-[#FFC48A] font-bold">{story.author}</span>
                    <Link
                      to="/login"
                      className="font-extrabold text-[#FF319F] hover:underline flex items-center gap-1"
                    >
                      <span>Try Live Demo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* FAQ ACCORDION */}
        {/* ============================================================ */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pb-6">
          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              Frequently Asked Questions
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#3D172D]">
              Everything you need to know about Quizbee
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-[#E8DDE4] shadow-xs overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-5 text-left font-bold text-sm text-[#3D172D] flex items-center justify-between gap-4 cursor-pointer hover:bg-[#F5EFF2]/50"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#756873] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 text-xs text-[#756873] leading-relaxed border-t border-[#F5EFF2] pt-3 animate-in fade-in">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
