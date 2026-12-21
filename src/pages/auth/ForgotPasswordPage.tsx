import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { apiRequest } from '../../utils/api';
import { Mail, CheckCircle2 } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    await apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }).catch(() => {});
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <Link to="/login" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          ← Back to Sign In
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 space-y-6 text-center">
          {sent ? (
            <div className="space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-black text-[#3D172D]">Reset Link Sent</h2>
              <p className="text-xs text-[#756873]">
                We sent a password reset link to <strong>{email}</strong> if an account matches that address.
              </p>
              <Link
                to="/login"
                className="inline-block px-6 py-2.5 rounded-full text-xs font-extrabold bg-[#FF319F] text-[#3D172D]"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div className="text-center space-y-1">
                <h1 className="text-2xl font-black text-[#3D172D]">Reset Password</h1>
                <p className="text-xs text-[#756873]">
                  Enter your school or college email address to receive password reset instructions.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Academic Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="name@campus.edu"
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30"
              >
                Send Password Reset Email
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee School &amp; College Learning</p>
      </footer>
    </div>
  );
};

