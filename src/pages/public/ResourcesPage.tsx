import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { ARTICLES_DATA, WEBINARS_DATA } from '../../data/mockData';
import { BookOpen, Video, HelpCircle, ArrowRight, Sparkles } from 'lucide-react';

export const ResourcesPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Knowledge & Insights Hub
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            Research, Playbooks & Expert Masterclasses
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-xl mx-auto">
            Actionable corporate learning playbooks, instructional design guides, and on-demand webinars.
          </p>
        </section>

        {/* 3 Main Resource Tracks */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              to="/resources/blog"
              className="p-8 rounded-3xl bg-white border border-[#E8DDE4] shadow-xs hover:border-[#FF319F] hover:shadow-xl transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] text-[#FF319F] flex items-center justify-center font-bold">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-black text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                  L&D Insights Blog
                </h2>
                <p className="text-xs text-[#756873] leading-relaxed">
                  Articles on microlearning, AI content generation benchmarks, and neurodivergent accommodations.
                </p>
              </div>
              <div className="pt-6 flex items-center gap-1.5 text-xs font-bold text-[#FF319F]">
                <span>Read Articles ({ARTICLES_DATA.length})</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>

            <Link
              to="/resources/webinars"
              className="p-8 rounded-3xl bg-white border border-[#E8DDE4] shadow-xs hover:border-[#FF319F] hover:shadow-xl transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold">
                  <Video className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-black text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                  Webinars & Events
                </h2>
                <p className="text-xs text-[#756873] leading-relaxed">
                  Live interactive sessions and on-demand recordings with enterprise VP and CLO guest speakers.
                </p>
              </div>
              <div className="pt-6 flex items-center gap-1.5 text-xs font-bold text-[#FF319F]">
                <span>Browse Sessions ({WEBINARS_DATA.length})</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>

            <Link
              to="/help"
              className="p-8 rounded-3xl bg-white border border-[#E8DDE4] shadow-xs hover:border-[#FF319F] hover:shadow-xl transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-600 flex items-center justify-center font-bold">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-black text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                  Help Center & Docs
                </h2>
                <p className="text-xs text-[#756873] leading-relaxed">
                  Step-by-step guides for authoring, setting up SAML SSO, Canvas LTI integration, and CSV imports.
                </p>
              </div>
              <div className="pt-6 flex items-center gap-1.5 text-xs font-bold text-[#FF319F]">
                <span>Search Documentation</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          </div>
        </section>

        {/* Featured Latest Blog Post */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="text-xs font-bold uppercase text-[#FF319F]">Featured Editorial</span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#3D172D]">
                {ARTICLES_DATA[0].title}
              </h2>
              <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                {ARTICLES_DATA[0].summary}
              </p>
              <div className="flex items-center gap-4 text-xs text-[#756873] pt-2">
                <span>By {ARTICLES_DATA[0].author.name}</span>
                <span>•</span>
                <span>{ARTICLES_DATA[0].readTime}</span>
              </div>
              <div className="pt-4">
                <Link
                  to={`/resources/blog/${ARTICLES_DATA[0].slug}`}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
                >
                  <span>Read Article</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 h-64 rounded-2xl overflow-hidden shadow-md">
              <img
                src={ARTICLES_DATA[0].coverImage}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

