import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { ArrowRight, Mail, Lock, Building2 } from 'lucide-react';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');

  const handleStartTrial = (e: React.FormEvent) => {
    e.preventDefault();
    // Navigate into the onboarding wizard with preserved state
    navigate(`/onboarding?company=${encodeURIComponent(company)}&email=${encodeURIComponent(email)}`);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <Link to="/login" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          Already have an account? Sign In →
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D]">
              14-Day Full Enterprise Trial
            </span>
            <h1 className="text-2xl font-black text-[#3D172D]">Start your Quizbee Trial</h1>
            <p className="text-xs text-[#756873]">
              No credit card required. Experience AI authoring, real-time hosting, and team analytics.
            </p>
          </div>

          <form onSubmit={handleStartTrial} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1">Company / Organization</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Acme Technologies Inc."
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-[1.01] transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Continue to Workspace Onboarding</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 text-center text-[11px] text-[#756873]">
            By continuing, you agree to Quizbee's{' '}
            <Link to="/terms" className="underline hover:text-[#3D172D]">Terms of Service</Link> and{' '}
            <Link to="/privacy" className="underline hover:text-[#3D172D]">Privacy Policy</Link>.
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Enterprise Learning</p>
      </footer>
    </div>
  );
};

