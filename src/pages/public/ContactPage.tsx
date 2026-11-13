import React, { useState } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { Mail, Phone, Building2, CheckCircle2, ArrowRight } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    learners: '250-1,000 Employees',
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between selection:bg-[#FF319F] selection:text-white">
      <Navbar />

      <main className="space-y-16 py-12">
        <section className="max-w-4xl mx-auto px-4 text-center space-y-4">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
            Enterprise Sales & Support
          </span>
          <h1 className="text-4xl sm:text-6xl font-black text-[#3D172D] tracking-tight">
            Let's Talk Enterprise Learning
          </h1>
          <p className="text-sm sm:text-base text-[#756873] max-w-xl mx-auto">
            Schedule a personalized architectural walkthrough or inquire about custom volume pricing and security reviews.
          </p>
        </section>

        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 shadow-xl">
            {submitted ? (
              <div className="text-center py-10 space-y-4">
                <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
                <h3 className="text-2xl font-black text-[#3D172D]">Inquiry Received!</h3>
                <p className="text-xs sm:text-sm text-[#756873] max-w-md mx-auto">
                  An Enterprise Learning Architect will reach out to <strong>{formData.email}</strong> within 4 business hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Your Full Name</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Jane Doe"
                      className="w-full px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Corporate Work Email</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="jane@company.com"
                      className="w-full px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Company Legal Name</label>
                    <input
                      type="text"
                      required
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      placeholder="Acme Global Inc."
                      className="w-full px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Estimated Learner Audience</label>
                    <select
                      value={formData.learners}
                      onChange={(e) => setFormData({ ...formData, learners: e.target.value })}
                      className="w-full px-4 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    >
                      <option>50-250 Employees</option>
                      <option>250-1,000 Employees</option>
                      <option>1,000-5,000 Employees</option>
                      <option>5,000+ Global Enterprise</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">How can we help your team?</label>
                  <textarea
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tell us about your learning objectives, upcoming compliance deadlines, or LMS requirements..."
                    className="w-full p-3 text-xs font-medium rounded-xl border border-[#E8DDE4]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30"
                >
                  Send Inquiry to Enterprise Team
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

