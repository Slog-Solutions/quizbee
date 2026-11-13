import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { Check, X, Sparkles, ArrowRight, ShieldCheck, HelpCircle } from 'lucide-react';

export const PricingPage: React.FC = () => {
  const [billingPeriod, setBillingPeriod] = useState<'annual' | 'monthly'>('annual');

  const plans = [
    {
      id: 'starter',
      name: 'Team Starter',
      badge: 'Up to 50 Learners',
      monthlyPrice: 15,
      annualPrice: 12,
      desc: 'Ideal for fast-moving startups and departmental teams running weekly knowledge sprints.',
      features: [
        'Up to 50 active learners',
        '2 Author / Trainer accounts',
        'AI Studio (50 generations / month)',
        'Unlimited live & async sessions',
        'Standard Question formats & polls',
        '30-Day analytics report retention',
        'Standard email support',
      ],
      notIncluded: [
        'Curriculum pathway prerequisite gates',
        'AI Roleplay conversational simulations',
        'Custom SSO (SAML 2.0 / Okta)',
        'LMS LTI 1.3 integration',
        'Dedicated Customer Success Manager',
      ],
      ctaText: 'Start 14-Day Free Trial',
      ctaLink: '/signup?plan=starter',
      highlighted: false,
    },
    {
      id: 'pro',
      name: 'Business Pro',
      badge: 'Most Popular',
      monthlyPrice: 22,
      annualPrice: 18,
      desc: 'Comprehensive training suite for scaling mid-market companies needing compliance and pathways.',
      features: [
        'Up to 250 active learners',
        '10 Author / Trainer accounts',
        'Unlimited AI Studio generations',
        'Sequential Curriculum Pathways with score gates',
        'Full AI Conversational Roleplay',
        'CSV/Excel Bulk Roster Ingestion',
        'Unlimited analytics retention & CSV export',
        'Slack & Microsoft Teams bots',
        'Priority 4-hour SLA support',
      ],
      notIncluded: [
        'Custom SSO (SAML 2.0 / Okta)',
        'LMS LTI 1.3 Canvas/Moodle sync',
        'Custom DPA & legal security review',
      ],
      ctaText: 'Start 14-Day Free Trial',
      ctaLink: '/signup?plan=pro',
      highlighted: true,
    },
    {
      id: 'enterprise',
      name: 'Enterprise Suite',
      badge: 'Full Scale',
      monthlyPrice: 32,
      annualPrice: 26,
      desc: 'Complete corporate learning infrastructure with strict security, SSO, and LMS gradebook sync.',
      features: [
        '500+ active learners (customizable volume)',
        'Unlimited Author & Trainer accounts',
        'Uncapped AI Studio generation',
        'Enterprise SAML 2.0, Okta & Azure AD SSO',
        'LMS LTI 1.3 Advantage two-way sync',
        'Workday & BambooHR automated provisioning',
        'Zero Data Retention Enterprise Guarantee',
        'Custom SLA (99.99% uptime guarantee)',
        'Dedicated Enterprise Customer Success Architect',
      ],
      notIncluded: [],
      ctaText: 'Contact Enterprise Sales',
      ctaLink: '/contact?intent=enterprise',
      highlighted: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-20 py-12">
        {/* Header */}
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Transparent Enterprise Pricing
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            Predictable plans designed to scale with your team.
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-xl mx-auto">
            All plans include a full 14-day free trial. No credit card required. Cancel anytime.
          </p>

          {/* Billing Switcher Toggle */}
          <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#E8DDE4] shadow-xs mt-4">
            <button
              onClick={() => setBillingPeriod('annual')}
              className={`px-5 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                billingPeriod === 'annual'
                  ? 'bg-[#3D172D] text-white shadow-xs'
                  : 'text-[#756873] hover:text-[#3D172D]'
              }`}
            >
              Annual Billing (Save 20%)
            </button>
            <button
              onClick={() => setBillingPeriod('monthly')}
              className={`px-5 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                billingPeriod === 'monthly'
                  ? 'bg-[#3D172D] text-white shadow-xs'
                  : 'text-[#756873] hover:text-[#3D172D]'
              }`}
            >
              Monthly Billing
            </button>
          </div>
        </section>

        {/* 3 Plan Cards */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {plans.map((p) => {
              const price = billingPeriod === 'annual' ? p.annualPrice : p.monthlyPrice;

              return (
                <div
                  key={p.id}
                  className={`rounded-3xl p-8 flex flex-col justify-between transition-all relative ${
                    p.highlighted
                      ? 'bg-white border-2 border-[#FF319F] shadow-2xl ring-4 ring-[#FF319F]/20 -translate-y-2'
                      : 'bg-white border border-[#E8DDE4] shadow-xs hover:border-[#FF319F]/40'
                  }`}
                >
                  {p.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#FF319F] text-[#3D172D] text-[10px] font-black uppercase tracking-wider shadow-md">
                      {p.badge}
                    </div>
                  )}

                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xl font-extrabold text-[#3D172D]">{p.name}</h3>
                      <p className="text-xs text-[#756873] mt-1.5 leading-relaxed">{p.desc}</p>
                    </div>

                    <div className="pt-2">
                      <span className="text-4xl font-black text-[#3D172D] font-mono">${price}</span>
                      <span className="text-xs text-[#756873]"> / learner / month</span>
                      <p className="text-[11px] text-[#756873] mt-0.5">
                        {billingPeriod === 'annual' ? 'Billed annually' : 'Billed monthly'}
                      </p>
                    </div>

                    {/* Features List */}
                    <div className="space-y-3 pt-4 border-t border-[#F5EFF2] text-xs">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#3D172D]">
                        Included Entitlements:
                      </p>
                      {p.features.map((f) => (
                        <div key={f} className="flex items-start gap-2.5 text-[#21151E]">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </div>
                      ))}
                      {p.notIncluded.map((f) => (
                        <div key={f} className="flex items-start gap-2.5 text-[#756873]/60 line-through">
                          <X className="w-4 h-4 text-[#756873]/40 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-8">
                    <Link
                      to={p.ctaLink}
                      className={`w-full py-3.5 rounded-full text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        p.highlighted
                          ? 'bg-[#FF319F] text-[#3D172D] hover:bg-[#ff4aa8] shadow-lg shadow-[#FF319F]/30 hover:scale-105'
                          : 'bg-[#3D172D] text-white hover:bg-[#21151E]'
                      }`}
                    >
                      <span>{p.ctaText}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Detailed Feature Comparison Table */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-[#3D172D]">
              Complete Plan Feature Comparison
            </h2>
            <p className="text-xs text-[#756873]">
              Side-by-side comparison across content creation, delivery, security, and integrations.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5EFF2] text-[#756873] uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Capability</th>
                  <th className="p-4 text-center">Team Starter</th>
                  <th className="p-4 text-center font-bold text-[#FF319F]">Business Pro</th>
                  <th className="p-4 text-center">Enterprise Suite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFF2]">
                <tr className="bg-[#FFF8F4] font-bold text-[#3D172D]">
                  <td colSpan={4} className="p-3">Content Creation & AI Studio</td>
                </tr>
                <tr>
                  <td className="p-4">AI Question Generation from Documents/URLs</td>
                  <td className="p-4 text-center">50 / month</td>
                  <td className="p-4 text-center font-bold text-emerald-600">Unlimited</td>
                  <td className="p-4 text-center font-bold text-emerald-600">Unlimited Uncapped</td>
                </tr>
                <tr>
                  <td className="p-4">Question Types (MCQ, Select, Matching, Slide)</td>
                  <td className="p-4 text-center">All 10 Formats</td>
                  <td className="p-4 text-center">All 10 Formats</td>
                  <td className="p-4 text-center font-bold">All Formats + Custom Rubrics</td>
                </tr>
                <tr>
                  <td className="p-4">Sequential Learning Pathways</td>
                  <td className="p-4 text-center text-[#756873]">—</td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="p-4">Conversational AI Roleplay Simulations</td>
                  <td className="p-4 text-center text-[#756873]">—</td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                </tr>

                <tr className="bg-[#FFF8F4] font-bold text-[#3D172D]">
                  <td colSpan={4} className="p-3">Security, Governance & SSO</td>
                </tr>
                <tr>
                  <td className="p-4">SAML 2.0 / Okta / Azure AD SSO</td>
                  <td className="p-4 text-center text-[#756873]">—</td>
                  <td className="p-4 text-center text-[#756873]">—</td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="p-4">LMS LTI 1.3 Canvas / Moodle Gradebook Sync</td>
                  <td className="p-4 text-center text-[#756873]">—</td>
                  <td className="p-4 text-center text-[#756873]">—</td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="p-4">SOC2 Type II & Zero Data Retention Guarantee</td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                  <td className="p-4 text-center"><Check className="w-4 h-4 text-emerald-600 mx-auto" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

