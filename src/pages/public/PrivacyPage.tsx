import React from 'react';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { ShieldCheck } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>SOC2 Type II & GDPR Verified</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-[#3D172D]">Privacy Policy</h1>
          <p className="text-xs text-[#756873]">Last Updated: November 13, 2026</p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-sm space-y-6 text-xs sm:text-sm text-[#21151E] leading-relaxed">
          <h2 className="text-lg font-black text-[#3D172D]">1. Enterprise Zero-Retention Commitment</h2>
          <p>
            Quizbee ("we", "our", or "the Platform") guarantees that customer proprietary data, documents, slides, and employee assessment transcripts are never used to train public foundational AI models. All AI Studio ingestion occurs in ephemeral, memory-only pipelines.
          </p>

          <h2 className="text-lg font-black text-[#3D172D]">2. Data Collected & Tenancy Isolation</h2>
          <p>
            We collect organizational credentials (name, email, role) necessary to authenticate sessions and generate verifiable training audit logs. All tenant data is cryptographically segregated with row-level security.
          </p>

          <h2 className="text-lg font-black text-[#3D172D]">3. Data Retention & Deletion</h2>
          <p>
            Upon account termination or explicit administrative request, all tenant data and associated reports are permanently purged within 30 days.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

