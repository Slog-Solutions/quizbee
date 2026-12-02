import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { CASE_STUDIES } from '../../data/mockData';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Award,
  Play,
  Users2,
  CheckCircle2,
  Check,
  ChevronDown,
  HelpCircle,
  BookOpen,
  Lock,
  Layers,
  Radio,
  FileText,
  Sliders,
  Globe,
  Star,
  Quote,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [activePlatformTab, setActivePlatformTab] = useState<'ai' | 'assessment' | 'lesson' | 'courses' | 'analytics'>('ai');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [activeRoleTab, setActiveRoleTab] = useState<'trainer' | 'learner' | 'hr'>('trainer');

  const faqs = [
    {
      q: 'How does Quizbee differ from standard legacy Learning Management Systems (LMS)?',
      a: 'Traditional corporate LMS platforms suffer from 12% voluntary completion rates because they deliver static, passive click-through presentations. Quizbee combines AI instant authoring, bite-sized gamified participation (with live leaderboards, streaks, and chimes), and continuous knowledge check-ins, driving 4x retention and 98% voluntary on-time completion.',
    },
    {
      q: 'Does Quizbee use our company documents or prompts to train public AI models?',
      a: 'Never. Quizbee enforces zero data retention on all proprietary documents and uploaded PDFs. Content is processed ephemerally in-memory, stripped of customer PII, and isolated strictly within your tenant boundaries.',
    },
    {
      q: 'Can employees participate on their mobile phones without downloading an app?',
      a: 'Yes! Employees join live or self-paced activities simply by entering a 6-digit game PIN or clicking an invite link in Slack or email. The responsive web player works flawlessly on iOS Safari, Android Chrome, tablets, and desktop browsers.',
    },
    {
      q: 'What LMS standards and SSO protocols are supported?',
      a: 'Quizbee supports full LTI 1.3 Advantage for two-way gradebook sync with Canvas, Blackboard, and Moodle, along with SCORM/xAPI exports and enterprise SAML 2.0 / Okta / Azure AD SSO.',
    },
    {
      q: 'Can managers track audit-ready compliance scores?',
      a: 'Yes. Every session and pathway generates verifiable timestamped logs with accuracy distributions, response speeds, and downloadable CSV/PDF audit certificates.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-24 sm:space-y-32">
        {/* ============================================================ */}
        {/* HERO SECTION */}
        {/* ============================================================ */}
        <section className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 overflow-hidden">
          {/* Subtle warm glow background */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-to-tr from-[#FF319F]/15 via-[#FFC48A]/20 to-transparent blur-3xl pointer-events-none -z-10" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Column: Value Prop & CTAs */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                {/* Pill Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#3D172D] text-white text-xs font-bold shadow-md shadow-[#3D172D]/10">
                  <span className="w-2 h-2 rounded-full bg-[#FF319F] animate-pulse" />
                  <span className="text-[#FFC48A]">The Future of Workplace Learning</span>
                  <span className="text-white/40">|</span>
                  <span className="text-white">Quizbee for Business</span>
                </div>

                {/* H1 Heading */}
                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-[#3D172D] tracking-tight leading-[1.02]">
                  Transform workplace training into{' '}
                  <span className="text-[#FF319F] relative inline-block">
                    measurable
                    <svg className="absolute -bottom-2 left-0 w-full h-3 text-[#FFC48A]" viewBox="0 0 100 12" preserveAspectRatio="none">
                      <path d="M0,8 Q50,0 100,8" stroke="currentColor" strokeWidth="4" fill="none" />
                    </svg>
                  </span>{' '}
                  impact.
                </h1>

                {/* Supporting Copy */}
                <p className="text-base sm:text-xl text-[#756873] max-w-2xl mx-auto lg:mx-0 leading-relaxed font-medium">
                  AI-powered content creation, gamified real-time engagement, and audit-grade analytics. Train new hires, deliver compliance, and ramp sales teams in minutes.
                </p>

                {/* CTAs Cluster */}
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                  <Link
                    to="/signup"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-sm font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-lg shadow-[#FF319F]/30 hover:scale-105 transition-all cursor-pointer"
                  >
                    <span>Start Free 14-Day Trial</span>
                    <ArrowRight className="w-4 h-4 text-[#3D172D]" />
                  </Link>

                  <Link
                    to="/platform"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full text-sm font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#F5EFF2] hover:border-[#3D172D] transition-all"
                  >
                    <Play className="w-4 h-4 text-[#FF319F] fill-current" />
                    <span>See Interactive Demo</span>
                  </Link>

                  <Link
                    to="/join/QUIZ88"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-4 rounded-full text-xs font-bold text-[#756873] hover:text-[#3D172D]"
                  >
                    <span>Quick Join PIN</span>
                    <span className="font-mono text-[#3D172D] font-extrabold bg-[#FFC48A]/40 px-2 py-0.5 rounded-md">QUIZ88</span>
                  </Link>
                </div>

                {/* Micro social proof under CTAs */}
                <div className="flex items-center justify-center lg:justify-start gap-4 pt-3 text-xs text-[#756873]">
                  <div className="flex items-center gap-1 text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span><strong>4.9/5</strong> rated by 1,200+ Enterprise L&D Leaders</span>
                </div>
              </div>

              {/* Right Column: Interactive Product Composition Mockup */}
              <div className="lg:col-span-5 relative">
                <div className="relative rounded-3xl bg-white border border-[#E8DDE4] shadow-2xl overflow-hidden p-2">
                  {/* Mock Browser Frame Header */}
                  <div className="h-9 px-4 bg-[#F5EFF2] rounded-t-2xl flex items-center justify-between border-b border-[#E8DDE4]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-[#756873]">
                      quizbee.live/host/QUIZ88
                    </span>
                    <span className="w-4" />
                  </div>

                  {/* Mock Interactive Activity UI */}
                  <div className="p-5 sm:p-6 bg-[#3D172D] text-white rounded-b-2xl space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-500/30 text-rose-300 font-bold uppercase text-[10px] flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                        Live Session
                      </span>
                      <span className="text-[#FFC48A] font-mono font-bold">Question 3 of 5</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-center">
                      <h4 className="text-xs sm:text-sm font-extrabold text-white">
                        Standard protocol for suspicious executive wire requests?
                      </h4>
                    </div>

                    {/* Tactile Mock Choices */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-3 rounded-xl bg-rose-900/40 border border-rose-500/40 text-[11px] font-bold">
                        A: Comply urgently
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-800/80 border-2 border-emerald-400 text-[11px] font-bold ring-2 ring-emerald-400/40 flex items-center justify-between">
                        <span>B: Verify out-of-band</span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      </div>
                      <div className="p-3 rounded-xl bg-amber-900/40 border border-amber-500/40 text-[11px] font-bold">
                        C: Ask for password
                      </div>
                      <div className="p-3 rounded-xl bg-blue-900/40 border border-blue-500/40 text-[11px] font-bold">
                        D: Forward external
                      </div>
                    </div>

                    {/* Floating Floating Metric Pill */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/10 border border-white/20 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🦁</span>
                        <div>
                          <p className="text-[11px] font-bold text-white">Alex Rivera</p>
                          <p className="text-[9px] text-[#FFC48A]">Streak x3 🔥</p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-[#FF319F] text-sm">+100 pts</span>
                    </div>
                  </div>
                </div>

                {/* Floating Badge (Authoring Speed) */}
                <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl border border-[#E8DDE4] p-3.5 shadow-xl flex items-center gap-3 animate-in slide-in-from-bottom-4 duration-500">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    ⚡
                  </div>
                  <div>
                    <p className="text-xs font-black text-[#3D172D]">AI Studio Ingestion</p>
                    <p className="text-[11px] text-[#756873]">40-Page PDF → Quiz in 45s</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* LOGO STRIP & PROOF METRICS */}
        {/* ============================================================ */}
        <section className="border-y border-[#E8DDE4] bg-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <p className="text-center text-xs font-bold uppercase tracking-widest text-[#756873]">
              Trusted by Learning & Development Teams at Leading Enterprises
            </p>

            <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-75 grayscale hover:grayscale-0 transition-all">
              {['Finova Capital', 'NexaCloud Global', 'HealthFirst Medical', 'Stellar Logistics', 'Acme Technologies', 'Vanguard Systems'].map((corp) => (
                <span key={corp} className="text-base sm:text-lg font-black tracking-tighter text-[#3D172D] hover:text-[#FF319F] transition-colors">
                  {corp}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-[#F5EFF2] text-center">
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#FF319F] font-mono">98.4%</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Compliance Completion</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#3D172D] font-mono">4.2x</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Knowledge Retention</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#FF319F] font-mono">80%</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Time Saved with AI Studio</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-black text-[#3D172D] font-mono">1.2M+</p>
                <p className="text-xs font-bold text-[#3D172D] mt-1">Learning Sprints Delivered</p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* PLATFORM OVERVIEW TABS */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="px-3.5 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              One Unified Workspace
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight">
              Everything you need to create, deliver, and measure learning.
            </h2>
            <p className="text-sm sm:text-base text-[#756873]">
              Replace fragmented tools with an all-in-one corporate learning platform.
            </p>
          </div>

          {/* Interactive Category Chips */}
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-2">
            {[
              { id: 'ai', label: 'AI Content Studio', icon: <Sparkles className="w-4 h-4" /> },
              { id: 'assessment', label: 'Interactive Quizzes', icon: <HelpCircle className="w-4 h-4" /> },
              { id: 'lesson', label: 'Microlearning Slides', icon: <BookOpen className="w-4 h-4" /> },
              { id: 'courses', label: 'Curriculum Pathways', icon: <Layers className="w-4 h-4" /> },
              { id: 'analytics', label: 'Audit Analytics', icon: <TrendingUp className="w-4 h-4" /> },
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

          {/* Tab Showcase Card */}
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              {activePlatformTab === 'ai' && (
                <>
                  <span className="text-xs font-extrabold text-[#FF319F] uppercase tracking-wider">Fast-Track Content Authoring</span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">Instant generation from company documents</h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Upload your internal SOPs, security guidelines, or sales decks. Quizbee AI extracts core objectives, creates multiple choice, matching, and true/false questions with calibrated corporate distractors.
                  </p>
                  <ul className="space-y-2 text-xs font-bold text-[#3D172D] pt-2">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Supports PDF, DOCX, PPTX, Web URLs, and YouTube</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Zero data retention enterprise guarantee</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Full editorial review before publishing</li>
                  </ul>
                  <Link to="/trainer/ai-studio" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2">
                    <span>Try AI Studio Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'assessment' && (
                <>
                  <span className="text-xs font-extrabold text-emerald-600 uppercase tracking-wider">Engaging Assessments</span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">10+ question formats built for knowledge retention</h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    From multiple select and drag-and-drop categorization to live opinion polls and scenario matching, create assessments that engage rather than bore.
                  </p>
                  <ul className="space-y-2 text-xs font-bold text-[#3D172D] pt-2">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Configurable timers, points, and pass thresholds</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Instant explanations for every answer</li>
                  </ul>
                  <Link to="/trainer/library" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2">
                    <span>Explore Question Types</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'lesson' && (
                <>
                  <span className="text-xs font-extrabold text-indigo-600 uppercase tracking-wider">Microlearning Lessons</span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">Instructional slides with embedded check-ins</h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Break 60-minute presentations into 5-minute interactive lessons. Alternate between rich markdown slides and immediate check-for-understanding questions.
                  </p>
                  <Link to="/trainer/library" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2">
                    <span>Browse Sample Lessons</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'courses' && (
                <>
                  <span className="text-xs font-extrabold text-purple-600 uppercase tracking-wider">Structured Pathways</span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">Sequential curricula with prerequisite score gates</h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Enforce compliance by locking progressive modules until learners achieve minimum passing scores on earlier milestones.
                  </p>
                  <Link to="/trainer/courses" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2">
                    <span>Explore Learning Pathways</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}

              {activePlatformTab === 'analytics' && (
                <>
                  <span className="text-xs font-extrabold text-amber-600 uppercase tracking-wider">Executive Analytics</span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#3D172D]">Audit-grade reports and CSV exports</h3>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    Identify knowledge gaps before they cause security incidents. Track department completion rates, question distractor distributions, and individual certifications.
                  </p>
                  <Link to="/trainer/reports" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline pt-2">
                    <span>View Analytics Sample</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}
            </div>

            {/* Visual Preview */}
            <div className="p-6 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] shadow-inner">
              <div className="p-5 rounded-2xl bg-white border border-[#E8DDE4] shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#756873]">
                  <span className="text-[#3D172D]">Quizbee Engine Mockup</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px]">Active</span>
                </div>
                <div className="h-32 bg-[#F5EFF2] rounded-xl flex items-center justify-center text-xs font-mono text-[#756873]">
                  {activePlatformTab === 'ai' && '⚡ Semantic Parsing & Distractor Calibration Engine'}
                  {activePlatformTab === 'assessment' && '🎯 Interactive Scored Canvas with Timer & Audio'}
                  {activePlatformTab === 'lesson' && '📖 Slide-Based Microlearning Experience'}
                  {activePlatformTab === 'courses' && '🎓 Sequential Module Milestones (Locked / Unlocked)'}
                  {activePlatformTab === 'analytics' && '📊 Response Distribution & CSV Export Generation'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* USE CASES GRID */}
        {/* ============================================================ */}
        <section className="bg-white py-20 border-y border-[#E8DDE4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center space-y-3 max-w-3xl mx-auto">
              <span className="px-3.5 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FFC48A]/40 text-[#3D172D]">
                Enterprise Use Cases
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight">
                Designed for every high-stakes corporate learning moment.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  title: 'Employee Onboarding',
                  desc: 'Accelerate 30-day ramp, instill company culture, and verify tech stack proficiency.',
                  link: '/solutions/employee-onboarding',
                  tag: '45% Faster Ramp',
                },
                {
                  title: 'Compliance & Security',
                  desc: 'SOC2, HIPAA, and anti-phishing sprints that achieve 98% voluntary on-time completion.',
                  link: '/solutions/compliance-training',
                  tag: 'Audit Ready',
                },
                {
                  title: 'Sales Enablement',
                  desc: 'Weekly product release battlecards and objection-handling roleplay simulations.',
                  link: '/solutions/sales-enablement',
                  tag: 'Revenue Lift',
                },
                {
                  title: 'Product Training',
                  desc: 'Certify customer engineers and support teams on complex SaaS software releases.',
                  link: '/solutions/product-training',
                  tag: 'Continuous Learning',
                },
                {
                  title: 'Team Town Halls & All-Hands',
                  desc: 'High-energy live competitive challenges that unite remote and hybrid global workforces.',
                  link: '/solutions/team-engagement',
                  tag: 'High Energy',
                },
                {
                  title: 'Customer Training & Certification',
                  desc: 'Deliver client-facing product academies with verified digital completion certificates.',
                  link: '/solutions/product-training',
                  tag: 'Retention & CSAT',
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
                    <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  <div className="pt-6 flex items-center gap-1.5 text-xs font-extrabold text-[#FF319F] group-hover:translate-x-1 transition-transform">
                    <span>Explore Playbook</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* ROLE-SPECIFIC PERSONA VALUE PROPS */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#3D172D] text-white">
              Built for the Entire Organization
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#3D172D]">
              Value for every stakeholder.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-8 rounded-3xl bg-white border border-[#E8DDE4] shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xl">
                🎓
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">For Trainers & L&D Authors</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Save 80% of creation time with AI Studio. Convert slide decks and SOPs into interactive quizzes, customize distractors, and deliver live in meetings.
              </p>
              <ul className="text-xs text-[#3D172D] space-y-1.5 font-semibold pt-2">
                <li>• 60-second AI content generation</li>
                <li>• Reorderable question editor canvas</li>
                <li>• Live control room & participant leaderboard</li>
              </ul>
            </div>

            <div className="p-8 rounded-3xl bg-white border border-[#E8DDE4] shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF8F4] text-[#FF319F] border border-[#FFC48A] flex items-center justify-center font-bold text-xl">
                ⚡
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">For Employees & Learners</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                No boring 40-minute monologues. Engage with bite-sized questions, immediate feedback, friendly competition, and downloadable certificates.
              </p>
              <ul className="text-xs text-[#3D172D] space-y-1.5 font-semibold pt-2">
                <li>• Mobile-first 6-digit PIN join flow</li>
                <li>• Streaks, chimes, and instant answer explanations</li>
                <li>• Inclusive accessibility & text accommodations</li>
              </ul>
            </div>

            <div className="p-8 rounded-3xl bg-white border border-[#E8DDE4] shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xl">
                🛡️
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">For HR & Enterprise Leadership</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Sleep well at night knowing annual SOC 2, HIPAA, and conduct requirements are voluntary, verified, and backed by downloadable audit CSV logs.
              </p>
              <ul className="text-xs text-[#3D172D] space-y-1.5 font-semibold pt-2">
                <li>• 98%+ voluntary completion rates</li>
                <li>• SOC2 Type II, GDPR, and SAML 2.0 SSO</li>
                <li>• Automated LMS & HRIS roster synchronization</li>
              </ul>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* CUSTOMER PROOF / TESTIMONIALS */}
        {/* ============================================================ */}
        <section className="bg-[#3D172D] text-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FFC48A]">
                Customer Outcomes & Case Studies
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white">
                Proven results across global organizations.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {CASE_STUDIES.map((cs) => (
                <div
                  key={cs.slug}
                  className="bg-white/5 rounded-3xl border border-white/10 p-8 space-y-6 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-black text-[#FFC48A]">{cs.companyName}</span>
                      <span className="text-xs text-white/60">{cs.industry}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 py-4 border-y border-white/10 text-center">
                      <div>
                        <p className="text-2xl font-black text-[#FF319F] font-mono">{cs.stat1}</p>
                        <p className="text-[10px] text-white/70">{cs.stat1Label}</p>
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white font-mono">{cs.stat2}</p>
                        <p className="text-[10px] text-white/70">{cs.stat2Label}</p>
                      </div>
                      <div>
                        <p className="text-2xl font-black text-[#FFC48A] font-mono">{cs.stat3}</p>
                        <p className="text-[10px] text-white/70">{cs.stat3Label}</p>
                      </div>
                    </div>

                    <p className="text-sm text-white/90 italic leading-relaxed">
                      "{cs.quote}"
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    <span className="text-[#FFC48A] font-bold">{cs.author}</span>
                    <Link
                      to={`/customers/${cs.slug}`}
                      className="font-extrabold text-[#FF319F] hover:underline flex items-center gap-1"
                    >
                      <span>Read Story</span>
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
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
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
                    <ChevronDown className={`w-4 h-4 text-[#756873] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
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

