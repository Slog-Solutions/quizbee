import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { WEBINARS_DATA } from '../../data/mockData';
import { ArrowLeft, Clock, Calendar, CheckCircle2, Play } from 'lucide-react';

export const WebinarDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const webinar = WEBINARS_DATA.find((w) => w.slug === slug) || WEBINARS_DATA[0];

  const [registered, setRegistered] = useState(false);
  const [email, setEmail] = useState('');

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) setRegistered(true);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-12 py-12">
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            to="/resources/webinars"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-[#3D172D]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Webinars</span>
          </Link>

          <div className="space-y-3">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              {webinar.category} • {webinar.status === 'upcoming' ? 'Upcoming Live' : 'Recorded Session'}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight leading-tight">
              {webinar.title}
            </h1>
            <p className="text-sm text-[#756873] leading-relaxed">
              {webinar.description}
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#756873] py-2 border-y border-[#E8DDE4]">
            <span className="flex items-center gap-1.5 font-bold text-[#3D172D]">
              <Calendar className="w-4 h-4 text-[#FF319F]" />
              {webinar.date}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5 font-bold text-[#3D172D]">
              <Clock className="w-4 h-4 text-[#FF319F]" />
              {webinar.duration}
            </span>
          </div>
        </section>

        {/* Video Player or Registration Form */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {webinar.status === 'on_demand' ? (
            <div className="bg-black rounded-3xl overflow-hidden aspect-video flex items-center justify-center shadow-2xl relative">
              <div className="text-center text-white space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#FF319F] text-[#3D172D] flex items-center justify-center mx-auto hover:scale-110 transition-transform cursor-pointer">
                  <Play className="w-8 h-8 fill-current ml-1" />
                </div>
                <p className="text-sm font-bold">Click to Play Masterclass Recording</p>
                <p className="text-xs text-white/60">Duration: {webinar.duration}</p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 shadow-sm space-y-6">
              {registered ? (
                <div className="text-center py-6 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h3 className="text-xl font-black text-[#3D172D]">You're Registered!</h3>
                  <p className="text-xs text-[#756873]">
                    Calendar invitation and unique join link sent to <strong>{email}</strong>.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <h3 className="text-lg font-black text-[#3D172D]">Register for Free Live Access</h3>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Corporate Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="name@company.com"
                      className="w-full px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30"
                  >
                    Confirm Registration
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

        {/* Key Takeaways */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 space-y-4">
            <h3 className="text-sm font-extrabold text-[#3D172D] uppercase tracking-wider">
              What You Will Learn in this Masterclass:
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#21151E]">
              {webinar.keyTakeaways.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

