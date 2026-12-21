import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../utils/api';
import {
  User,
  Mail,
  Lock,
  ArrowRight,
  GraduationCap,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';

type SignupTrack = 'learner' | 'teacher';

export const SignupPage: React.FC = () => {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const preselectedPlan = searchParams.get('plan');
  const [track, setTrack] = useState<SignupTrack>(preselectedPlan ? 'teacher' : 'learner');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [isMinor, setIsMinor] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await register({
        name: name.trim() || (track === 'teacher' ? 'Faculty Member' : 'Student Learner'),
        email: email.trim() || undefined,
        username: username.trim() || undefined,
        password,
        role: track,
        department: department.trim() || undefined,
        gradeLevel: gradeLevel.trim() || undefined,
        isMinor: track === 'learner' ? isMinor : false,
      });

      if (!result.success) {
        setError(result.error || 'Could not complete registration.');
        return;
      }

      if (track === 'learner' && joinCode.trim()) {
        await apiRequest('/api/classes/join-by-code', {
          method: 'POST',
          body: JSON.stringify({ joinCode: joinCode.trim().toUpperCase() }),
        });
      }

      if (track === 'teacher') {
        addToast({
          title: 'Account Created!',
          message: 'Next step: Activate your Free Starter Pack or buy a plan via Razorpay.',
          type: 'success',
        });
        const planSuffix = preselectedPlan ? `&plan=${encodeURIComponent(preselectedPlan)}` : '';
        navigate(`/teacher/billing?welcome=1${planSuffix}`, { replace: true });
        return;
      }

      navigate(result.rolePortal || '/learn', { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between">
        <Logo size="md" />
        <Link to="/login" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          Already have an account? <span className="text-[#FF319F] underline">Sign In</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1 text-center">
            <h1 className="text-2xl font-black text-[#3D172D]">Create Quizbee Account</h1>
            <p className="text-xs text-[#756873]">
              Sign up as a Student or Teacher. Educators select a Free or Paid plan inside the portal after sign up.
            </p>
          </div>

          {/* Clean Role Selector: Learner vs Teacher */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTrack('learner')}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                track === 'learner'
                  ? 'border-[#FF319F] bg-pink-50/40'
                  : 'border-[#E8DDE4] hover:border-[#3D172D]/30'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs text-[#3D172D]">
                <GraduationCap className="w-4 h-4 text-[#FF319F]" />
                <span>Student / Learner</span>
              </div>
              <p className="text-[11px] text-[#756873] mt-1">
                Join classes, take quizzes &amp; study courses free.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTrack('teacher')}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                track === 'teacher'
                  ? 'border-[#FF319F] bg-pink-50/40'
                  : 'border-[#E8DDE4] hover:border-[#3D172D]/30'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs text-[#3D172D]">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <span>Teacher / Educator</span>
              </div>
              <p className="text-[11px] text-[#756873] mt-1">
                Create account first, then pick Free Starter or buy a plan.
              </p>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Alex Rivera"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E8DDE4] focus:border-[#FF319F] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">
                  {track === 'learner' ? 'Email (or leave blank if minor)' : 'School / Institute Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required={track === 'teacher' || !username.trim()}
                    placeholder="name@campus.edu"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E8DDE4] focus:border-[#FF319F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">
                  Username (Optional)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="alex_r"
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#E8DDE4] focus:border-[#FF319F] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E8DDE4] focus:border-[#FF319F] focus:outline-none"
                />
              </div>
            </div>

            {track === 'learner' ? (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">
                      Class Join Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="e.g. BIO101"
                      className="w-full px-3 py-2.5 text-sm font-mono uppercase rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">
                      Grade / Year (Optional)
                    </label>
                    <input
                      type="text"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      placeholder="Grade 11 / Sophomore"
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#756873] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isMinor}
                    onChange={(e) => setIsMinor(e.target.checked)}
                    className="accent-[#FF319F]"
                  />
                  <span>Student is under 13 (username-only account enabled)</span>
                </label>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">
                    Subject / Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Biology, Mathematics, Computer Science"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#E8DDE4]"
                  />
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    After creating your account, you&apos;ll be taken to our portal plan screen where you can activate the{' '}
                    <strong>Free Starter Pack (₹0)</strong> or buy a plan via <strong>Razorpay</strong>.
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full text-xs font-extrabold text-white bg-[#FF319F] hover:bg-[#E01C86] shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>
                {loading
                  ? 'Creating Account...'
                  : track === 'teacher'
                  ? 'Create Account & Choose Plan Next'
                  : 'Create Student Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        Quizbee School &amp; College Learning Platform
      </footer>
    </div>
  );
};
