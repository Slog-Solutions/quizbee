import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { UserRole } from '../../types';
import { DEMO_ACCOUNTS } from '../../data/mockData';
import {
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  UserCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useQuizbee();
  const navigate = useNavigate();
  const location = useLocation();

  // Retrieve destination from ProtectedRoute if user was intercepted
  const fromLocation = (location.state as { from?: { pathname: string } })?.from?.pathname;

  const [loginId, setLoginId] = useState('admin@quizbee.com');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const result = await login(loginId, password);
      if (result.success) {
        // If there was a redirect route and it matches role clearance, route there; otherwise use rolePortal
        const destination = result.rolePortal || '/learn';
        navigate(destination, { replace: true });
      } else {
        setErrorMessage(result.error || 'Invalid Login ID or Password.');
      }
    } catch (err: any) {
      setErrorMessage('Authentication request failed. Please check your network and credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFillAccount = async (account: (typeof DEMO_ACCOUNTS)[0]) => {
    setLoginId(account.email);
    setPassword(account.password);
    setErrorMessage(null);
    setIsLoading(true);

    const result = await login(account.email, account.password);
    setIsLoading(false);
    if (result.success) {
      navigate(account.portalPath, { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      {/* Header */}
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <Link to="/" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          ← Back to Public Website
        </Link>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Standard Login Form */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 mb-1">
                <Lock className="w-3 h-3 text-rose-600" />
                <span>Zero-Trust RBAC Authentication</span>
              </div>
              <h1 className="text-2xl font-black text-[#3D172D]">Sign in to Quizbee</h1>
              <p className="text-xs text-[#756873]">
                Enter your Login ID / Corporate Email and Password to access your assigned portal.
              </p>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Authentication Error</p>
                  <p className="text-[11px] text-rose-700 leading-snug">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                  Login ID / Corporate Email:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="e.g. admin@quizbee.com or admin"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-semibold text-[#3D172D] focus:outline-hidden focus:border-[#FF319F] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-[#3D172D]">Password:</label>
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
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter account password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-semibold text-[#3D172D] focus:outline-hidden focus:border-[#FF319F] focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#756873] hover:text-[#3D172D] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-[#756873]">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="rounded border-[#E8DDE4] text-[#FF319F] focus:ring-0"
                  />
                  <span className="text-[11px] font-semibold">Remember this enterprise device</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl font-black text-xs sm:text-sm text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{isLoading ? 'Authenticating with RBAC...' : 'Sign in to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center pt-2">
              <p className="text-xs text-[#756873]">
                Need an enterprise organization account?{' '}
                <Link to="/signup" className="font-bold text-[#FF319F] hover:underline">
                  Start 14-day company trial
                </Link>
              </p>
            </div>
          </div>

          {/* Right Column: Pre-Configured Role Credentials (RBAC Guide) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 rounded-3xl bg-white border border-[#E8DDE4] shadow-md space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-[#3D172D] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#FF319F]" />
                  <span>Role-Based Test Credentials (RBAC Matrix)</span>
                </h2>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Ready to Test
                </span>
              </div>
              <p className="text-[11px] text-[#756873]">
                Click any role card below to instantly populate credentials and evaluate its isolated
                portal experience.
              </p>
            </div>

            <div className="space-y-3">
              {DEMO_ACCOUNTS.map((account) => (
                <div
                  key={account.role}
                  className="bg-white rounded-2xl border border-[#E8DDE4] p-4 hover:border-[#FF319F] hover:shadow-md transition-all space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-black uppercase tracking-wider px-2 py-0.5 rounded-full border text-[10px] ${account.badgeColor}`}
                      >
                        {account.role}
                      </span>
                      <span className="font-bold text-xs text-[#3D172D]">{account.name}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickFillAccount(account)}
                      className="px-2.5 py-1 rounded-lg bg-[#FFF8F4] border border-[#FFC48A] text-[#3D172D] font-bold text-[11px] hover:bg-[#FF319F] hover:border-[#FF319F] transition-all cursor-pointer shrink-0"
                    >
                      Auto-Fill & Sign In →
                    </button>
                  </div>

                  <p className="text-[11px] text-[#756873] leading-relaxed">{account.description}</p>

                  <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] flex items-center justify-between font-mono text-[11px] text-[#3D172D]">
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#756873] block">
                        Login ID / Email:
                      </span>
                      <span className="font-bold">{account.email}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#756873] block">
                        Password:
                      </span>
                      <span className="font-bold bg-white px-2 py-0.5 rounded border border-[#E8DDE4]">
                        {account.password}
                      </span>
                    </div>
                  </div>

                  <div className="text-[10px] text-[#756873] flex items-center justify-between pt-0.5">
                    <span>Authorized Landing:</span>
                    <span className="font-mono font-bold text-[#3D172D]">{account.portalPath}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto w-full text-center text-xs text-[#756873] py-2">
        Quizbee Zero-Trust Enterprise Security • Role-Based Access Control Active
      </footer>
    </div>
  );
};
