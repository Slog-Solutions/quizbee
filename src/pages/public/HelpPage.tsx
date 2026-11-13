import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { Search, BookOpen, Key, Users, Settings, Workflow, ChevronRight } from 'lucide-react';

export const HelpPage: React.FC = () => {
  const [search, setSearch] = useState('');

  const categories = [
    {
      title: 'Getting Started & Account Setup',
      desc: 'Creating your workspace, setting roles, and inviting first teammates.',
      icon: <Users className="w-5 h-5 text-[#FF319F]" />,
      articles: [
        'How to create an organization workspace',
        'Understanding user roles: Admin, Trainer, Manager, Learner',
        'Bulk inviting employees using CSV/XLSX imports',
      ],
    },
    {
      title: 'AI Studio & Content Authoring',
      desc: 'Prompt formatting, document ingestion, and question editing.',
      icon: <BookOpen className="w-5 h-5 text-emerald-600" />,
      articles: [
        'Generating a quiz from a 40-page PDF document',
        'Calibrating corporate distractors with AI Refiner',
        'Adding instructional markdown slides between questions',
      ],
    },
    {
      title: 'Live Hosting & Asynchronous Delivery',
      desc: 'Running real-time control rooms and setting compliance gates.',
      icon: <Settings className="w-5 h-5 text-purple-600" />,
      articles: [
        'How to host a live challenge session with PIN code',
        'Configuring sequential learning paths with passing score locks',
        'Setting mandatory compliance deadlines and automatic reminders',
      ],
    },
    {
      title: 'SSO & LMS Integrations',
      desc: 'SAML 2.0, Okta, Canvas LTI 1.3, and Slack bots.',
      icon: <Key className="w-5 h-5 text-amber-600" />,
      articles: [
        'Setting up Okta & SAML 2.0 Single Sign-On',
        'Canvas LMS LTI 1.3 Advantage gradebook passback setup',
        'Configuring the Slack and Microsoft Teams bot',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Knowledge Base & Documentation
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            How Can We Help You Today?
          </h1>

          <div className="max-w-lg mx-auto relative pt-4">
            <Search className="w-4 h-4 text-[#756873] absolute left-4 top-1/2 mt-2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search help articles (e.g. SAML SSO, AI Studio, CSV import)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F] shadow-xs"
            />
          </div>
        </section>

        {/* Categories Grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {categories.map((cat) => (
              <div
                key={cat.title}
                className="bg-white rounded-3xl border border-[#E8DDE4] p-8 shadow-xs hover:border-[#FF319F] transition-all space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#F5EFF2] border border-[#E8DDE4]">
                    {cat.icon}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#3D172D]">{cat.title}</h3>
                    <p className="text-xs text-[#756873]">{cat.desc}</p>
                  </div>
                </div>

                <div className="pt-2 space-y-2 border-t border-[#F5EFF2]">
                  {cat.articles.map((art) => (
                    <div
                      key={art}
                      className="p-2.5 rounded-xl hover:bg-[#FFF8F4] flex items-center justify-between text-xs font-semibold text-[#21151E] cursor-pointer group"
                    >
                      <span className="group-hover:text-[#FF319F] transition-colors">{art}</span>
                      <ChevronRight className="w-4 h-4 text-[#756873]" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Support contact card */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="bg-[#3D172D] text-white rounded-3xl p-8 space-y-3">
            <h3 className="text-xl font-black">Can't find what you are looking for?</h3>
            <p className="text-xs text-[#FFC48A]">
              Our enterprise support specialists are available 24/7 for dedicated assistance.
            </p>
            <div className="pt-2">
              <Link
                to="/contact"
                className="inline-block px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
              >
                Contact Enterprise Support
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

