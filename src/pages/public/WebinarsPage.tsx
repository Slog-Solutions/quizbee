import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { WEBINARS_DATA } from '../../data/mockData';
import { Video, Calendar, Clock, ArrowRight, Play } from 'lucide-react';

export const WebinarsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Webinars & Masterclasses
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            Learn from Chief Learning Officers & L&D Innovators
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-xl mx-auto">
            Live interactive roundtables and on-demand video masterclasses on scaling workplace training.
          </p>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {WEBINARS_DATA.map((webinar) => (
              <div
                key={webinar.slug}
                className="bg-white rounded-3xl border border-[#E8DDE4] p-8 shadow-xs hover:shadow-xl transition-all flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-[#FFC48A]/40 text-[#3D172D]">
                      {webinar.category}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      webinar.status === 'upcoming' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {webinar.status === 'upcoming' ? 'Live Upcoming' : 'On-Demand'}
                    </span>
                  </div>

                  <h2 className="text-xl font-black text-[#3D172D] leading-snug">
                    {webinar.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">
                    {webinar.description}
                  </p>

                  <div className="flex items-center gap-3 pt-2 text-xs text-[#756873]">
                    <Clock className="w-4 h-4 text-[#FF319F]" />
                    <span>{webinar.date} • {webinar.duration}</span>
                  </div>

                  {/* Speaker box */}
                  <div className="p-3.5 rounded-2xl bg-[#F5EFF2] flex items-center gap-3">
                    <img src={webinar.speaker.avatar} alt="" className="w-10 h-10 rounded-full object-cover border-2 border-[#FFC48A]" />
                    <div>
                      <p className="text-xs font-bold text-[#3D172D]">{webinar.speaker.name}</p>
                      <p className="text-[11px] text-[#756873]">{webinar.speaker.title}, {webinar.speaker.company}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    to={`/resources/webinars/${webinar.slug}`}
                    className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all flex items-center justify-center gap-2"
                  >
                    <span>{webinar.status === 'upcoming' ? 'Register for Free' : 'Watch On-Demand'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

