import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail, User, ShieldCheck } from 'lucide-react';

export const InviteAcceptPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { register, currentUser, isAuthenticated } = useAuth();

  const prefilledEmail = searchParams.get('email') || '';
  const orgName = searchParams.get('org') || 'Acme Technologies Inc.';

  const [name, setName] = useState('');
  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const maskedToken = token
    ? token.length > 10
      ? `${token.slice(0, 6)}…${token.slice(-4)}`
      : token
    : 'INVITE';

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || password.length < 8) {
      setError('Please enter your work email and choose a password (min 8 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        name: name.trim() || 'Invited Member',
        email: email.trim(),
        password,
        organizationName: orgName,
      });

      if (result.success) {
        navigate(result.rolePortal || '/learn');
        return;
      }
      setError(result.error || 'Could not accept workspace invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <Link to="/login" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          Already registered? Sign In →
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Invitation Token: {maskedToken}
            </span>
            <h1 className="text-2xl font-black text-[#3D172D]">Accept Workspace Invite</h1>
            <p className="text-xs text-[#756873]">
              You have been invited to collaborate inside <strong className="text-[#3D172D]">{orgName}</strong>.
            </p>
          </div>

          {isAuthenticated && currentUser ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-3 text-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <p>
                Signed in as <strong>{currentUser.email}</strong> ({currentUser.role}).
              </p>
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3D172D] text-white font-bold"
              >
                <span>Open My Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleAcceptInvite} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Jordan Taylor"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Invited Email</label>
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

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Set Password (min 8 chars)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    placeholder="Create a secure password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{submitting ? 'Activating Membership...' : 'Activate Account & Join'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Workspace Invitations</p>
      </footer>
    </div>
  );
};
