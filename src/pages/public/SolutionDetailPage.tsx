import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Play,
  Users2,
  Boxes,
} from 'lucide-react';

export const SolutionDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  const solutionMap: Record<string, {
    title: string;
    headline: string;
    summary: string;
    stat1: string;
    stat1Label: string;
    stat2: string;
    stat2Label: string;
    stat3: string;
    stat3Label: string;
    benefits: string[];
    sampleActivityPin: string;
    sampleActivityName: string;
  }> = {
    'employee-onboarding': {
      title: 'Employee Onboarding & Culture Integration',
      headline: 'Ramp new hires 45% faster and cement company culture from day one.',
      summary: 'Replace static 80-page onboarding manuals with bite-sized, gamified daily knowledge sprints. Ensure new engineers, sales reps, and customer specialists retain vital workflows with verified confidence.',
      stat1: '45%',
      stat1Label: 'Faster Ramp to Productivity',
      stat2: '94%',
      stat2Label: '90-Day Retention Rate',
      stat3: '4.8/5',
      stat3Label: 'New Hire Experience Score',
      benefits: [
        'Automated 30-day sequential pathway from culture to technical stack',
        'Direct integration with Workday and BambooHR for automated enrollment',
        'Gamified team leaderboards that build camaraderie across remote cohorts',
      ],
      sampleActivityPin: 'QUIZ88',
      sampleActivityName: 'Acme Cultural Values & Tech Stack',
    },
    'compliance-training': {
      title: 'Mandatory Compliance & Security Training',
      headline: 'Transform painful annual regulatory checkboxes into 98% voluntary completion.',
      summary: 'SOC 2 Type II, HIPAA, GDPR, and anti-phishing training does not have to be painful. By packaging regulatory material into interactive scenarios with real-time feedback, employees actively engage and retain knowledge.',
      stat1: '98.4%',
      stat1Label: 'On-time Voluntary Completion',
      stat2: '78%',
      stat2Label: 'Fewer Phishing Click-Throughs',
      stat3: 'Zero',
      stat3Label: 'Audit Non-Compliance Findings',
      benefits: [
        'Audit-grade timestamped completion logs with 1-click CSV export',
        'Zero-retention LLM processing of internal security documentation',
        'Automated re-testing on incorrectly answered security scenarios',
      ],
      sampleActivityPin: 'QUIZ88',
      sampleActivityName: 'SOC 2 Type II Cybersecurity Fundamentals',
    },
    'sales-enablement': {
      title: 'Sales Enablement & Deal Mastery',
      headline: 'Equip enterprise account executives to crush objections and win competitive deals.',
      summary: 'Ensure revenue teams master product releases, competitor differentiators, and procurement pricing with weekly 5-minute competitive sprints and simulated CISO roleplays.',
      stat1: '34%',
      stat1Label: 'Win Rate Increase in Competitive Deals',
      stat2: '60 Days',
      stat2Label: 'Ramp Time for New Enterprise AEs',
      stat3: '4.2x',
      stat3Label: 'Feature Knowledge Stickiness',
      benefits: [
        'AI Studio generates battlecards from technical product notes in 45 seconds',
        'Simulated CISO conversation roleplay with instant rubric evaluation',
        'Live competitions in weekly sales kickoffs and revenue standups',
      ],
      sampleActivityPin: 'BEE42',
      sampleActivityName: 'Enterprise Solution Selling & Objection Handling',
    },
    'product-training': {
      title: 'Continuous Product Certification',
      headline: 'Certify customer engineers and support teams on rapid software updates.',
      summary: 'With weekly SaaS releases, technical documentation becomes obsolete quickly. Quizbee empowers product managers to publish interactive certification modules in minutes.',
      stat1: '80%',
      stat1Label: 'Authoring Time Saved with AI Studio',
      stat2: '92%',
      stat2Label: 'Support First-Contact Resolution',
      stat3: '1.2k',
      stat3Label: 'Certifications Issued',
      benefits: [
        'Sequential milestone locking requiring 80% score to proceed',
        'Embed interactive check-in questions directly into release video streams',
        'Digital certificates of completion with unique verification IDs',
      ],
      sampleActivityPin: 'QUIZ88',
      sampleActivityName: 'Quizbee Enterprise AI Architecture Walkthrough',
    },
    'team-engagement': {
      title: 'Global Team Engagement & Town Halls',
      headline: 'Turn passive listeners into enthusiastic participants during all-hands meetings.',
      summary: 'Bring global remote and hybrid teams together with live synchronized challenge arenas. Watch leaderboards update in real time as colleagues compete for company pride.',
      stat1: '100%',
      stat1Label: 'Meeting Attendance Engagement',
      stat2: '5,000+',
      stat2Label: 'Concurrent Players in Live Sessions',
      stat3: '4.9/5',
      stat3Label: 'Employee Morale Rating',
      benefits: [
        'Zero-app join: scan QR code or enter 6-digit PIN on mobile browser',
        'Team vs. team departmental tournaments with aggregated scoring',
        'Live sound chimes, celebration confetti, and podium celebrations',
      ],
      sampleActivityPin: 'QUIZ88',
      sampleActivityName: 'Global All-Hands Live Challenge',
    },
  };

  const current = solutionMap[slug || ''] || solutionMap['employee-onboarding'];

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            to="/solutions"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-[#3D172D]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Solutions Hub</span>
          </Link>

          <div className="space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              {current.title}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight leading-tight">
              {current.headline}
            </h1>
            <p className="text-sm sm:text-base text-[#756873] max-w-3xl leading-relaxed">
              {current.summary}
            </p>
          </div>

          {/* Proof Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 text-center shadow-xs">
              <p className="text-3xl font-black text-[#FF319F] font-mono">{current.stat1}</p>
              <p className="text-xs font-bold text-[#3D172D] mt-1">{current.stat1Label}</p>
            </div>
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 text-center shadow-xs">
              <p className="text-3xl font-black text-[#3D172D] font-mono">{current.stat2}</p>
              <p className="text-xs font-bold text-[#3D172D] mt-1">{current.stat2Label}</p>
            </div>
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 text-center shadow-xs">
              <p className="text-3xl font-black text-emerald-600 font-mono">{current.stat3}</p>
              <p className="text-xs font-bold text-[#3D172D] mt-1">{current.stat3Label}</p>
            </div>
          </div>
        </section>

        {/* Benefits Breakdown Card */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-sm space-y-6">
            <h2 className="text-xl sm:text-2xl font-black text-[#3D172D]">
              Key Solution Capabilities
            </h2>

            <div className="space-y-4">
              {current.benefits.map((b, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="p-1 rounded-full bg-emerald-100 text-emerald-800 shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#21151E] leading-relaxed">
                    {b}
                  </p>
                </div>
              ))}
            </div>

            {/* Test Activity CTA */}
            <div className="pt-6 border-t border-[#F5EFF2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#3D172D]">Test this solution in action:</p>
                <p className="text-xs text-[#756873]">Experience: {current.sampleActivityName}</p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  to={`/join/${current.sampleActivityPin}`}
                  className="px-5 py-2.5 rounded-full text-xs font-bold bg-[#F5EFF2] hover:bg-[#E8DDE4] text-[#3D172D]"
                >
                  Join PIN: {current.sampleActivityPin}
                </Link>
                <Link
                  to="/signup"
                  className="px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs"
                >
                  Start Free Trial →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

