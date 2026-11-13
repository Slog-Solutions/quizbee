import React from 'react';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';

export const TermsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-5xl font-black text-[#3D172D]">Terms of Service</h1>
          <p className="text-xs text-[#756873]">Last Updated: November 13, 2026</p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-sm space-y-6 text-xs sm:text-sm text-[#21151E] leading-relaxed">
          <h2 className="text-lg font-black text-[#3D172D]">1. Subscription Entitlements & License</h2>
          <p>
            By subscribing to Quizbee, your organization receives a worldwide, non-exclusive license to author, deliver, and report on corporate learning activities based on your selected seat tier.
          </p>

          <h2 className="text-lg font-black text-[#3D172D]">2. Acceptable Use Policy</h2>
          <p>
            Organizations must ensure content uploaded to Quizbee does not violate third-party intellectual property or host unlawful material.
          </p>

          <h2 className="text-lg font-black text-[#3D172D]">3. Enterprise Service Level Agreement (SLA)</h2>
          <p>
            Enterprise Suite customers receive a 99.99% monthly uptime guarantee backed by financial service credits as detailed in their order form.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

