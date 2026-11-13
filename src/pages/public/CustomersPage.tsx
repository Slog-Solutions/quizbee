import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { CASE_STUDIES } from '../../data/mockData';
import { ArrowRight, Star, Quote } from 'lucide-react';

export const CustomersPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Customer Success Stories
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            How Industry Leaders Power Modern Learning with Quizbee
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-xl mx-auto">
            Discover measurable benchmarks in retention, compliance rates, and authoring productivity from top enterprise teams.
          </p>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {CASE_STUDIES.map((cs) => (
            <div
              key={cs.slug}
              className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-xs hover:shadow-xl transition-all grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-5">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-[#FFC48A]/40 text-[#3D172D]">
                    {cs.industry}
                  </span>
                  <span className="text-xs text-[#756873]">{cs.employees} Employees</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-[#3D172D] leading-tight">
                  {cs.companyName} achieves {cs.stat1} {cs.stat1Label.toLowerCase()}
                </h2>

                <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                  "{cs.quote}"
                </p>

                <p className="text-xs font-bold text-[#3D172D]">{cs.author}</p>

                <Link
                  to={`/customers/${cs.slug}`}
                  className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF319F] hover:underline"
                >
                  <span>Read Full Case Study</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Stats Box */}
              <div className="lg:col-span-5 bg-[#3D172D] text-white p-6 sm:p-8 rounded-3xl space-y-6 text-center">
                <div>
                  <p className="text-4xl font-black text-[#FF319F] font-mono">{cs.stat1}</p>
                  <p className="text-xs text-white/80 mt-1">{cs.stat1Label}</p>
                </div>
                <div className="pt-4 border-t border-white/10">
                  <p className="text-3xl font-black text-[#FFC48A] font-mono">{cs.stat2}</p>
                  <p className="text-xs text-white/80 mt-1">{cs.stat2Label}</p>
                </div>
                <div className="pt-4 border-t border-white/10">
                  <p className="text-3xl font-black text-white font-mono">{cs.stat3}</p>
                  <p className="text-xs text-white/80 mt-1">{cs.stat3Label}</p>
                </div>
              </div>
            </div>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
};

