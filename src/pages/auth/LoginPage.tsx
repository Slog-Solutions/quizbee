import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { UserRole } from '../../types';
import { DEMO_USERS } from '../../data/mockData';
import {
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  UserCheck,
  Lock,
  Mail,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { switchRole, addToast } = useQuizbee();
  const navigate = useNavigate();

  const [email, setEmail] = useState('s.jenkins@acmecloud.internal');
  const [password, setPassword] = useState('••••••••••••');

  const handleStandardLogin = (e: React.FormEvent) => {
    e.preventDefault();
    addToast({
      type: 'success',
      title: 'Signed In Successfully',
      message: `Welcome back! Redirecting to your workspace.`,
    });
    navigate('/app');
  };

  const handleQuickDemoLogin = (role: UserRole) => {
    switchRole(role);
    if (role === 'learner') {
      navigate('/learn');
    } else {
      navigate('/app');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <Link to="/" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          ← Back to Public Website
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-black text-[#3D172D]">Sign in to Quizbee</h1>
            <p className="text-xs text-[#756873]">Enter your company credentials to access your workspace.</p>
          </div>

          {/* Quick 1-Click Role Logins for seamless demo evaluation */}
          <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] space-y-2">
            <p className="text-[11px] font-bold text-[#3D172D] uppercase tracking-wider text-center">
              1-Click Instant Persona Sign-In:
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('admin')}
                className="p-2 rounded-xl bg-white border border-[#E8DDE4] hover:border-[#FF319F] font-bold text-[#3D172D] flex items-center gap-1.5 transition-all text-left truncate cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF319F] shrink-0" />
                <span className="truncate">Sarah (Admin)</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('trainer')}
                className="p-2 rounded-xl bg-white border border-[#E8DDE4] hover:border-[#FF319F] font-bold text-[#3D172D] flex items-center gap-1.5 transition-all text-left truncate cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Marcus (Trainer)</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('manager')}
                className="p-2 rounded-xl bg-white border border-[#E8DDE4] hover:border-[#FF319F] font-bold text-[#3D172D] flex items-center gap-1.5 transition-all text-left truncate cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">Elena (Manager)</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('learner')}
                className="p-2 rounded-xl bg-white border border-[#E8DDE4] hover:border-[#FF319F] font-bold text-[#3D172D] flex items-center gap-1.5 transition-all text-left truncate cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">Alex (Learner)</span>
              </button>
            </div>
          </div>

          {/* Standard Form */}
          <form onSubmit={handleStandardLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1">Corporate Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#3D172D]">Password</label>
                <Link to="/forgot-password" className="text-[11px] font-bold text-[#FF319F] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-[1.01] transition-all cursor-pointer"
            >
              Sign In to Account
            </button>
          </form>

          {/* SSO button */}
          <button
            type="button"
            onClick={() => handleQuickDemoLogin('admin')}
            className="w-full py-2.5 rounded-full text-xs font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#F5EFF2] transition-colors"
          >
            Sign In with Corporate SAML / Okta SSO
          </button>

          <p className="text-center text-xs text-[#756873]">
            New to Quizbee?{' '}
            <Link to="/signup" className="font-bold text-[#FF319F] hover:underline">
              Start Free Trial
            </Link>
          </p>
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Enterprise Learning</p>
      </footer>
    </div>
  );
};

