import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import {
  Users2,
  ShieldCheck,
  TrendingUp,
  Boxes,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

export const SolutionsPage: React.FC = () => {
  const solutions = [
    {
      slug: 'employee-onboarding',
      title: 'Employee Onboarding & Culture Integration',
      tagline: 'Ramp new hires 45% faster with active microlearning sprints.',
      desc: 'Replace overwhelming 50-page employee handbooks with 5-minute interactive modules. Guide new hires through company culture, toolchains, and security policies with measurable verification.',
      icon: <Users2 className="w-8 h-8 text-[#FF319F]" />,
      stats: '45% Faster Ramp • 94% Retention',
    },
    {
      slug: 'compliance-training',
      title: 'Mandatory Compliance & Security Training',
      tagline: 'Transform annual checkbox requirements into 98% voluntary completion.',
      desc: 'Turn SOC 2, HIPAA, GDPR, and anti-phishing requirements into collaborative team sprints. Timestamped verification logs provide audit-ready proof for regulators.',
      icon: <ShieldCheck className="w-8 h-8 text-emerald-600" />,
      stats: '98.4% Voluntary Completion • Zero Audit Findings',
    },
    {
      slug: 'sales-enablement',
      title: 'Sales Enablement & Deal Mastery',
      tagline: 'Arm account executives with winning battlecards and objection simulations.',
      desc: 'Ensure revenue teams stay ahead of weekly software releases and competitive changes. Practice handling CISO pushback in realistic AI conversational simulations.',
      icon: <TrendingUp className="w-8 h-8 text-[#FFC48A]" />,
      stats: '34% Win Rate Increase • 4x Knowledge Stickiness',
    },
    {
      slug: 'product-training',
      title: 'Continuous Product Certification',
      tagline: 'Certify customer success and engineering teams on complex feature releases.',
      desc: 'Transform technical release documentation into interactive certification tracks with prerequisite score gates.',
      icon: <Boxes className="w-8 h-8 text-purple-600" />,
      stats: '80% Authoring Time Saved • Verified Competencies',
    },
    {
      slug: 'team-engagement',
      title: 'Global Team Engagement & Town Halls',
      tagline: 'Unite hybrid workforces with high-energy live competitive challenges.',
      desc: 'Deliver memorable all-hands town hall quizzes, team competitions, and leadership challenges that turn passive viewers into active participants.',
      icon: <Sparkles className="w-8 h-8 text-amber-500" />,
      stats: '100% Meeting Attendance • High Energy Morale',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Enterprise Solutions Hub
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            Tailored Playbooks for Corporate Learning & Engagement
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-xl mx-auto">
            Discover how leading enterprises apply Quizbee to solve onboarding, compliance, revenue enablement, and culture.
          </p>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {solutions.map((sol) => (
            <div
              key={sol.slug}
              className="bg-white rounded-3xl border border-[#E8DDE4] p-8 shadow-xs hover:shadow-lg hover:border-[#FF319F] transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 group"
            >
              <div className="flex items-start gap-5 flex-1">
                <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] group-hover:bg-white transition-colors shrink-0">
                  {sol.icon}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-[#FF319F] uppercase">
                      {sol.stats}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                    {sol.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed max-w-2xl">
                    {sol.desc}
                  </p>
                </div>
              </div>

              <div className="shrink-0">
                <Link
                  to={`/solutions/${sol.slug}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs hover:scale-105 transition-all"
                >
                  <span>Explore Solution</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
};

