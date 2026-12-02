import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Check,
  Layers,
  Radio,
  BarChart3,
  Bot,
  Zap,
  Globe,
  Sliders,
  Workflow,
} from 'lucide-react';

export const PlatformPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-24 py-12">
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Quizbee Architecture & Engine
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight max-w-4xl mx-auto">
            The Enterprise Learning Engine Built for Real Knowledge Retention
          </h1>
          <p className="text-base sm:text-lg text-[#756873] max-w-2xl mx-auto leading-relaxed">
            Combining generative AI authoring, real-time gamified participation, and audit-grade analytics in one unified cloud ecosystem.
          </p>

          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/signup"
              className="px-8 py-3.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30"
            >
              Start Free Trial
            </Link>
            <Link
              to="/trainer/ai-studio"
              className="px-6 py-3.5 rounded-full text-xs font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#F5EFF2]"
            >
              Explore AI Studio
            </Link>
          </div>
        </section>

        {/* 5 Architecture Pillars */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] text-[#FF319F] flex items-center justify-center font-bold">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">1. Generative AI Authoring</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Ingest dense PDFs, slides, product links, and YouTube videos. Extracts core learning concepts, formulates calibrated distractors, and generates full explanations.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center font-bold">
                <Radio className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">2. Synchronous Live Arena</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Trainer control rooms with live response streaming, dynamic countdown timers, sound chimes, and instant leaderboards for company town halls and classroom sprints.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center font-bold">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">3. Progressive Curriculum Gates</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Bundle multiple modules into sequential tracks. Automatically lock advanced steps until learners reach minimum passing scores on earlier compliance milestones.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center font-bold">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">4. AI Conversational Roleplay</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Practice high-stakes sales objection handling, management 1-on-1s, and customer support de-escalation with simulated personas and instant rubric scoring.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center font-bold">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">5. Audit Analytics & Export</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Item-by-item distractor response curves, participant accuracy percentiles, and 1-click CSV/PDF export for regulatory auditors and compliance reviews.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center font-bold">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">6. Zero-Retention Security</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Dedicated tenant isolation, SOC 2 Type II certification, SAML 2.0 SSO, and ephemeral processing guarantees that your proprietary IP is never leaked.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

