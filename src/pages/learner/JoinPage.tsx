import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Hash, ArrowRight, QrCode, Sparkles, HelpCircle } from 'lucide-react';

export const JoinPage: React.FC = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const { getSession, fetchSessionByCode } = useQuizbee();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setError('Please enter a 6-character session PIN');
      return;
    }

    let session = getSession(clean);
    if (!session) {
      setChecking(true);
      try {
        session = (await fetchSessionByCode(clean)) || undefined;
      } finally {
        setChecking(false);
      }
    }
    if (!session) {
      setError(`No active session found with PIN "${clean}". Try "QUIZ88" or "BEE42".`);
      return;
    }

    navigate(`/join/${clean}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F4] justify-between">
      {/* Top Simple Bar */}
      <header className="p-6 flex items-center justify-between max-w-5xl mx-auto w-full">
        <Logo size="md" />
        <Link
          to="/login"
          className="text-xs font-bold text-[#756873] hover:text-[#3D172D] transition-colors"
        >
          Teacher / Admin Sign In →
        </Link>
      </header>

      {/* Center Join Form */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 sm:p-10 space-y-6 text-center animate-in zoom-in-95 duration-150">
          <div className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#FF319F] to-[#FFC48A] text-[#3D172D] flex items-center justify-center mx-auto shadow-md shadow-[#FF319F]/20">
              <Hash className="w-6 h-6 stroke-[2.5]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#3D172D]">
              Join a Learning Activity
            </h1>
            <p className="text-xs text-[#756873]">
              Enter the 6-character session PIN provided by your teacher or scan the classroom QR code.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setError('');
                }}
                maxLength={8}
                placeholder="e.g. QUIZ88"
                autoFocus
                className="w-full text-center text-3xl font-mono font-black tracking-widest uppercase p-4 rounded-2xl bg-[#F5EFF2] border-2 border-[#E8DDE4] focus:outline-none focus:border-[#FF319F] focus:bg-white text-[#3D172D] transition-all"
              />
              {error && (
                <p className="text-xs font-semibold text-rose-600 mt-2 animate-in fade-in">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={checking}
              className="w-full py-4 rounded-full text-sm font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-[1.02] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{checking ? 'Checking PIN...' : 'Enter Session'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Pins for Easy Testing */}
          <div className="pt-4 border-t border-[#F5EFF2] space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">
              Instant Live Demo Sessions:
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setCode('QUIZ88')}
                className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-[#FFF8F4] border border-[#FF319F]/40 text-[#FF319F] hover:bg-[#FF319F]/10 transition-colors"
              >
                QUIZ88 (Biology Live)
              </button>
              <button
                type="button"
                onClick={() => setCode('BEE42')}
                className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-[#FFF8F4] border border-[#FFC48A] text-[#3D172D] hover:bg-[#FFC48A]/20 transition-colors"
              >
                BEE42 (Campus Sprint)
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-6 text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee School &amp; College Learning. Safe, secure, and authenticated.</p>
      </footer>
    </div>
  );
};

