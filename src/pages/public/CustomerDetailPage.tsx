import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { CASE_STUDIES } from '../../data/mockData';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';

export const CustomerDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const cs = CASE_STUDIES.find((item) => item.slug === slug) || CASE_STUDIES[0];

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            to="/customers"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-[#3D172D]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Case Studies</span>
          </Link>

          <div className="space-y-3">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              {cs.companyName} • {cs.industry}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight leading-tight">
              How {cs.companyName} scaled training to {cs.employees} employees with {cs.stat1} completion.
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 text-center">
            <div className="p-5 rounded-2xl bg-white border border-[#E8DDE4]">
              <p className="text-2xl font-black text-[#FF319F] font-mono">{cs.stat1}</p>
              <p className="text-[11px] font-bold text-[#756873] mt-1">{cs.stat1Label}</p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#E8DDE4]">
              <p className="text-2xl font-black text-[#3D172D] font-mono">{cs.stat2}</p>
              <p className="text-[11px] font-bold text-[#756873] mt-1">{cs.stat2Label}</p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#E8DDE4]">
              <p className="text-2xl font-black text-emerald-600 font-mono">{cs.stat3}</p>
              <p className="text-[11px] font-bold text-[#756873] mt-1">{cs.stat3Label}</p>
            </div>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-sm space-y-8">
            <div className="space-y-3">
              <h2 className="text-xl font-black text-[#3D172D]">The Challenge</h2>
              <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">{cs.challenge}</p>
            </div>

            <div className="space-y-3">
              <h2 className="text-xl font-black text-[#3D172D]">The Solution</h2>
              <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">{cs.solution}</p>
            </div>

            <div className="p-6 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] space-y-2">
              <p className="text-sm font-bold text-[#3D172D] italic">"{cs.quote}"</p>
              <p className="text-xs font-bold text-[#FF319F]">— {cs.author}</p>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <Link to="/customers" className="text-xs font-bold text-[#756873]">
                ← Explore More Customer Stories
              </Link>
              <Link
                to="/signup"
                className="px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
              >
                Start Free Trial
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

