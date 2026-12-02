import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { DEMO_ACCOUNTS, EDUCATION_DEMO_ACCOUNTS } from '../../data/mockData';
import {
  ArrowRight,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  KeyRound,
  ChevronDown,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useQuizbee();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = (location.state as { from?: { pathname: string } })?.from?.pathname;

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoDrawer, setShowDemoDrawer] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const performLogin = async (idToUse: string, pwToUse: string) => {
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const result = await login(idToUse, pwToUse);
      if (result.success) {
        const destination =
          fromLocation && fromLocation !== '/login' ? fromLocation : result.rolePortal || '/learn';
        navigate(destination, { replace: true });
      } else {
        setErrorMessage(result.error || 'Invalid Login ID or Password.');
      }
    } catch {
      setErrorMessage('Authentication request failed. Please check your network and credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(loginId, password);
  };

  const handleFillAccount = (
    account: { email: string; password: string },
    autoSubmit: boolean
  ) => {
    setLoginId(account.email);
    setPassword(account.password);
    setErrorMessage(null);
    if (autoSubmit) {
      performLogin(account.email, account.password);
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
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
              <span>Enterprise SSO & RBAC</span>
            </div>
            <h1 className="text-2xl font-black text-[#3D172D]">Sign in to Quizbee</h1>
            <p className="text-xs text-[#756873]">
              Authenticate with your corporate credentials to enter your authorized role portal.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Authentication Failed</p>
                <p className="text-[11px] text-rose-700 leading-snug">{errorMessage}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                Corporate Email or Login ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-semibold text-[#3D172D] focus:outline-hidden focus:border-[#FF319F] focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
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
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl font-black text-xs sm:text-sm text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{isLoading ? 'Verifying Credentials...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Compact Toggle Button for Demo Credentials */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowDemoDrawer((prev) => !prev)}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-[#3D172D] bg-[#FFF8F4] border border-[#E8DDE4] hover:border-[#FF319F] transition-all flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>Demo Credentials (All 8 Roles)</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#756873] transition-transform ${
                  showDemoDrawer ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showDemoDrawer && (
              <div className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-3 max-h-96 overflow-y-auto">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#756873] px-1">
                  Corporate Track (Acme Technologies)
                </p>
                <div className="space-y-1.5">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <div
                      key={acc.role}
                      className="p-2.5 rounded-xl bg-white border border-[#E8DDE4] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span
                            className={`font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full border text-[9px] ${acc.badgeColor}`}
                          >
                            {acc.role}
                          </span>
                          <span className="font-bold text-[#3D172D] truncate">{acc.name}</span>
                        </div>
                        <p className="font-mono text-[10px] text-[#756873] truncate">
                          {acc.email} • <span className="text-[#3D172D] font-bold">{acc.password}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleFillAccount(acc, false)}
                          className="px-2 py-1 rounded-lg border border-[#E8DDE4] text-[10px] font-bold text-[#756873] hover:text-[#3D172D] hover:border-[#FF319F] cursor-pointer"
                        >
                          Fill
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleFillAccount(acc, true)}
                          className="px-2.5 py-1 rounded-lg bg-[#3D172D] text-white text-[10px] font-bold hover:bg-[#FF319F] hover:text-[#3D172D] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Sign In
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-[10px] font-black uppercase tracking-wider text-[#756873] px-1 pt-1">
                  K-12 Education Track (Oakridge Unified)
                </p>
                <div className="space-y-1.5">
                  {EDUCATION_DEMO_ACCOUNTS.map((acc) => (
                    <div
                      key={acc.role}
                      className="p-2.5 rounded-xl bg-white border border-[#E8DDE4] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span
                            className={`font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full border text-[9px] ${acc.badgeColor}`}
                          >
                            {acc.role}
                          </span>
                          <span className="font-bold text-[#3D172D] truncate">{acc.name}</span>
                        </div>
                        <p className="font-mono text-[10px] text-[#756873] truncate">
                          {acc.email} • <span className="text-[#3D172D] font-bold">{acc.password}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleFillAccount(acc, false)}
                          className="px-2 py-1 rounded-lg border border-[#E8DDE4] text-[10px] font-bold text-[#756873] hover:text-[#3D172D] hover:border-[#FF319F] cursor-pointer"
                        >
                          Fill
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleFillAccount(acc, true)}
                          className="px-2.5 py-1 rounded-lg bg-[#3D172D] text-white text-[10px] font-bold hover:bg-[#FF319F] hover:text-[#3D172D] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Sign In
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="text-center pt-2 border-t border-[#F5EFF2]">
            <p className="text-xs text-[#756873]">
              New employee or organization?{' '}
              <Link to="/signup" className="font-bold text-[#FF319F] hover:underline">
                Create Learner Account
              </Link>
            </p>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto w-full text-center text-xs text-[#756873] py-2">
        Quizbee Enterprise Security • Zero-Trust RBAC Active
      </footer>
    </div>
  );
};
