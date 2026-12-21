import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import { ArrowRight, BookOpen, Lock, Search, ShieldCheck, User, AlertCircle } from 'lucide-react';

interface ClassPreview {
  id: string;
  name: string;
  subject: string;
  gradeLevel: string;
  ownerName: string;
  joinCode: string;
  schoolName: string;
}

export const JoinClassPage: React.FC = () => {
  const { classCode } = useParams<{ classCode?: string }>();
  const navigate = useNavigate();
  const { currentUser, isAuthenticated, applyAuthSession } = useAuth();

  const [codeInput, setCodeInput] = useState((classCode || '').toUpperCase());
  const [classPreview, setClassPreview] = useState<ClassPreview | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [gradeLevel, setGradeLevel] = useState('9');
  const [isMinor, setIsMinor] = useState(true);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const lookupClass = async (codeToCheck: string) => {
    const clean = codeToCheck.trim().toUpperCase();
    if (!clean) return;
    setLookingUp(true);
    setLookupError(null);
    try {
      const { ok, data } = await apiRequest<ClassPreview & { error?: string }>(
        `/api/classes/code/${encodeURIComponent(clean)}`
      );
      if (ok && data?.id) {
        setClassPreview(data);
        setGradeLevel(data.gradeLevel || '9');
      } else {
        setClassPreview(null);
        setLookupError(data?.error || `No class found with code ${clean}.`);
      }
    } catch {
      setLookupError('Could not look up class code right now.');
    } finally {
      setLookingUp(false);
    }
  };

  useEffect(() => {
    if (classCode) {
      setCodeInput(classCode.toUpperCase());
      void lookupClass(classCode);
    }
  }, [classCode]);

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classPreview) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        token?: string;
        user?: any;
        rolePortal?: string;
        error?: string;
      }>('/api/classes/join-by-code', {
        method: 'POST',
        body: JSON.stringify({
          joinCode: classPreview.joinCode,
          username: isAuthenticated ? currentUser?.username : username.trim(),
          name: isAuthenticated ? currentUser?.name : name.trim(),
          password: isAuthenticated ? undefined : password,
          gradeLevel,
          isMinor,
        }),
      });

      if (ok && data?.success && data.token && data.user) {
        applyAuthSession(data.token, data.user);
        navigate('/learn/classes', { replace: true });
        return;
      }
      setSubmitError(data?.error || 'Could not enroll in class.');
    } catch {
      setSubmitError('Unable to reach server while joining class.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <Link to="/login" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          Already have a student account? Sign In →
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-sky-50 text-sky-700 border border-sky-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Classroom Enrollment
            </span>
            <h1 className="text-2xl font-black text-[#3D172D]">Join Your Class</h1>
            <p className="text-xs text-[#756873]">
              Enter your teacher&apos;s 6-character class code (e.g. <span className="font-mono font-bold">BIO101</span>). Students under 13 need no email address.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void lookupClass(codeInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="Class Code (e.g. BIO101)"
              maxLength={10}
              className="flex-1 px-4 py-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] font-mono text-xs font-bold uppercase text-[#3D172D]"
            />
            <button
              type="submit"
              disabled={lookingUp || !codeInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#3D172D] text-white text-xs font-bold hover:bg-[#FF319F] hover:text-[#3D172D] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{lookingUp ? '...' : 'Find'}</span>
            </button>
          </form>

          {lookupError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}

          {classPreview && (
            <form onSubmit={handleJoinClass} className="space-y-4 pt-2 border-t border-[#F5EFF2]">
              <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-1">
                <div className="flex items-center gap-2 text-sky-900 font-black text-sm">
                  <BookOpen className="w-4 h-4 text-sky-600" />
                  <span>{classPreview.name}</span>
                </div>
                <p className="text-[11px] text-sky-800">
                  {classPreview.ownerName} • {classPreview.schoolName} • Grade {classPreview.gradeLevel}
                </p>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {!isAuthenticated ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Student"
                      required
                      className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">
                      Student Username (no email required)
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="alex_bio_9"
                        required
                        className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">
                      Password (min 6 chars)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        required
                        placeholder="Choose a password"
                        className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#756873]">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                    />
                    <span>Privacy-minimized student account (no email required)</span>
                  </label>
                </>
              ) : (
                <p className="text-xs text-[#756873]">
                  Enrolling as <strong className="text-[#3D172D]">{currentUser?.name}</strong>.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{submitting ? 'Joining Class...' : `Join ${classPreview.name}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Student Enrollment</p>
      </footer>
    </div>
  );
};
