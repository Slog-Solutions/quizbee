import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { DEMO_ACCOUNTS } from '../../data/mockData';
import { Mail, Lock, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useQuizbee();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fromLocation = (location.state as { from?: { pathname?: string } })?.from?.pathname;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        const dest =
          fromLocation && fromLocation !== '/login' ? fromLocation : result.rolePortal || '/learn';
        navigate(dest, { replace: true });
      } else {
        setError(result.error || 'Invalid credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setIsLoading(true);
    try {
      const result = await login(demoEmail, demoPassword);
      if (result.success) {
        navigate(result.rolePortal || '/learn', { replace: true });
      } else {
        setError(result.error || 'Demo login failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <div className="flex items-center gap-3 text-xs font-bold">
          <Link to="/join" className="text-[#3D172D] hover:text-[#FF319F]">
            Join Live Quiz
          </Link>
          <Link
            to="/signup"
            className="px-4 py-2 rounded-full bg-[#3D172D] text-white hover:bg-[#5C2344]"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Login Form */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF8F4] border border-[#FFC48A] text-[#3D172D] text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>School &amp; College RBAC</span>
              </div>
              <h1 className="text-2xl font-black text-[#3D172D] pt-1">Welcome Back</h1>
              <p className="text-xs text-[#756873]">
                Sign in with your school or college email or username to open your portal.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {error}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">
                  Email or Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="name@campus.edu or username"
                    className="w-full pl-10 pr-4 py-2.5 text-sm font-semibold rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] focus:bg-white focus:border-[#FF319F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-[#3D172D]">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-[11px] font-bold text-[#FF319F] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm font-semibold rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] focus:bg-white focus:border-[#FF319F] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756873] hover:text-[#3D172D] cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-full text-xs font-extrabold text-white bg-[#FF319F] hover:bg-[#E01C86] shadow-md shadow-[#FF319F]/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <span>{isLoading ? 'Signing In...' : 'Sign In to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-center text-xs text-[#756873]">
              New student or faculty member?{' '}
              <Link to="/signup" className="font-extrabold text-[#FF319F] hover:underline">
                Create Account
              </Link>
            </p>
          </div>

          {/* 3-Role Campus Demo Drawer */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-6 sm:p-8 space-y-4">
            <div>
              <h2 className="font-display text-lg font-black text-[#3D172D]">
                Quick Access Demo Portals
              </h2>
              <p className="text-xs text-[#756873] mt-0.5">
                Three focused campus logins: Admin, Teacher, and Student / Learner.
              </p>
            </div>

            <div className="space-y-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <div
                  key={acc.role}
                  className="p-4 rounded-2xl border border-[#E8DDE4] bg-[#FFF8F4]/60 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${acc.badgeColor}`}
                      >
                        {acc.role}
                      </span>
                      <span className="text-sm font-black text-[#3D172D]">{acc.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setPassword(acc.password);
                        }}
                        className="px-3 py-1 rounded-lg border border-[#E8DDE4] bg-white text-[11px] font-bold text-[#3D172D] hover:bg-[#F5EFF2] cursor-pointer"
                      >
                        Fill
                      </button>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleQuickDemo(acc.email, acc.password)}
                        className="px-3 py-1 rounded-lg bg-[#3D172D] hover:bg-[#280D1D] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                      >
                        Sign In
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] font-mono text-[#756873]">
                    {acc.email} • {acc.password}
                  </p>
                  <p className="text-xs text-[#756873] leading-snug">{acc.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        Quizbee School &amp; College Learning • Role-Based Access Active
      </footer>
    </div>
  );
};
