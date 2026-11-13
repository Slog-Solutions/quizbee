import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { Shield, Sparkles, Target, Users2, ArrowRight } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Our Mission & Story
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            Building the Most Engaging Corporate Learning Experience on Earth
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-2xl mx-auto leading-relaxed">
            We believe enterprise training should never be a dull, passive checkbox. Quizbee combines AI instant authoring with game mechanics that employees genuinely look forward to.
          </p>
        </section>

        {/* Operating Pillars */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF8F4] text-[#FF319F] border border-[#FFC48A] flex items-center justify-center font-bold">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">Measurable Retention</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                We design every question interaction, timer, and score gate to maximize long-term recall and application on the job.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center font-bold">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">AI-Powered Speed</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Instructional designers cut content creation hours by 80% while keeping complete editorial control over corporate accuracy.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center font-bold">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#3D172D]">Strict Enterprise Trust</h3>
              <p className="text-xs text-[#756873] leading-relaxed">
                Zero data retention, tenant isolation, and SOC2 compliance ensure proprietary corporate intellectual property remains safeguarded.
              </p>
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-sm space-y-6">
            <h2 className="text-2xl font-black text-[#3D172D]">The Quizbee Story</h2>
            <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
              Founded by veterans in learning science and software engineering, Quizbee was born from a frustrating truth: enterprise employees spend billions of hours clicking through uninspired LMS slides, only to forget everything within a week.
            </p>
            <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
              Inspired by the rapid retention of live interactive quiz formats and the speed of modern generative AI, we built Quizbee specifically for high-performance workplaces: sales enablement, engineering onboarding, and regulatory compliance.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

