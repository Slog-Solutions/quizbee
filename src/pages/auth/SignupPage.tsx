import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import {
  ArrowRight,
  Mail,
  Lock,
  Building2,
  User,
  AlertCircle,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Users,
  CheckCircle2,
  Search,
} from 'lucide-react';

type SignupTrack = 'teacher' | 'business' | 'admin_demo' | 'student';

interface SchoolMatch {
  id: string;
  name: string;
  city?: string;
  state?: string;
}

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [track, setTrack] = useState<SignupTrack>('teacher');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Teacher school search state
  const [schoolQuery, setSchoolQuery] = useState('');
  const [schoolResults, setSchoolResults] = useState<SchoolMatch[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<SchoolMatch | null>(null);
  const [schoolNotListed, setSchoolNotListed] = useState(false);
  const [customSchoolName, setCustomSchoolName] = useState('');

  // School / District Admin Demo Request state
  const [orgType, setOrgType] = useState<'school' | 'district'>('school');
  const [roleTitle, setRoleTitle] = useState('Principal / Instructional Coach');
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  // Student class code shortcut
  const [classCode, setClassCode] = useState('');

  useEffect(() => {
    if (track !== 'teacher' || schoolNotListed) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      apiRequest<SchoolMatch[]>(`/api/orgs/schools?q=${encodeURIComponent(schoolQuery)}`)
        .then(({ ok, data }) => {
          if (!cancelled && ok && Array.isArray(data)) {
            setSchoolResults(data);
          }
        })
        .catch(() => {});
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [schoolQuery, track, schoolNotListed]);

  const handleTeacherOrBusinessSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await register({
        name: name.trim() || (track === 'teacher' ? 'Quizbee Educator' : 'Enterprise Learner'),
        email: email.trim(),
        password,
        role: track === 'teacher' ? 'teacher' : 'learner',
        organizationName:
          track === 'teacher'
            ? selectedSchool?.name || customSchoolName.trim() || 'Independent Educator'
            : company.trim(),
        schoolId: track === 'teacher' && !schoolNotListed ? selectedSchool?.id : undefined,
        schoolName:
          track === 'teacher' && (schoolNotListed || !selectedSchool)
            ? customSchoolName.trim() || schoolQuery.trim() || 'Independent Educator'
            : undefined,
      });

      if (result.success) {
        if (track === 'teacher') {
          navigate('/teacher', { replace: true });
        } else {
          navigate(`/onboarding?company=${encodeURIComponent(company)}&email=${encodeURIComponent(email)}`);
        }
        return;
      }
      setError(result.error || 'Could not create account. Please check your details.');
    } catch {
      setError('Unable to reach server. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { ok, data } = await apiRequest<{ success?: boolean; error?: string }>('/api/demo-requests', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          roleTitle,
          organizationName: company.trim(),
          organizationType: orgType,
        }),
      });
      if (ok && data?.success) {
        setDemoSubmitted(true);
        return;
      }
      setError(data?.error || 'Could not submit demo request.');
    } catch {
      setError('Unable to submit demo request right now.');
    } finally {
      setLoading(false);
    }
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
        <div className="max-w-lg w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-black text-[#3D172D]">Create Your Quizbee Account</h1>
            <p className="text-xs text-[#756873]">
              Select your workspace track to get the right portal and tools.
            </p>
          </div>

          {/* 4-Role / Track Picker */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'teacher' as SignupTrack, label: 'Teacher', sub: 'Free', icon: <GraduationCap className="w-4 h-4" /> },
              { id: 'student' as SignupTrack, label: 'Student', sub: 'Class Code', icon: <Users className="w-4 h-4" /> },
              { id: 'admin_demo' as SignupTrack, label: 'School / Dist.', sub: 'Demo Request', icon: <ShieldCheck className="w-4 h-4" /> },
              { id: 'business' as SignupTrack, label: 'For Business', sub: 'Corporate', icon: <Briefcase className="w-4 h-4" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTrack(item.id);
                  setError(null);
                  setDemoSubmitted(false);
                }}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  track === item.id
                    ? 'border-[#FF319F] bg-[#FF319F]/10 text-[#3D172D] shadow-xs'
                    : 'border-[#E8DDE4] bg-[#FFF8F4] text-[#756873] hover:border-[#3D172D]/40'
                }`}
              >
                <div className="mb-1 text-[#FF319F]">{item.icon}</div>
                <p className="text-xs font-black text-[#3D172D] leading-tight">{item.label}</p>
                <p className="text-[10px] opacity-80">{item.sub}</p>
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {track === 'student' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate(classCode.trim() ? `/join/class/${classCode.trim().toUpperCase()}` : '/join/class');
              }}
              className="space-y-4"
            >
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                Students join directly with a teacher&apos;s <strong>Class Code</strong> (e.g.{' '}
                <span className="font-mono font-bold">BIO101</span>) or a Live Session PIN—no personal email required for minors.
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Class Code</label>
                <input
                  type="text"
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                  placeholder="Enter class code (e.g. BIO101)"
                  required
                  className="w-full px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl border border-[#E8DDE4]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Continue to Class Join</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : track === 'admin_demo' ? (
            demoSubmitted ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h2 className="text-base font-black text-emerald-900">Institutional Demo Requested</h2>
                <p className="text-xs text-emerald-800">
                  School &amp; District Admin portals are provisioned strictly via verified invitation after institutional onboarding. We&apos;ve logged your request for <strong>{company}</strong>.
                </p>
              </div>
            ) : (
              <form onSubmit={handleDemoRequest} className="space-y-3.5">
                <div className="flex gap-2">
                  {(['school', 'district'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setOrgType(t)}
                      className={`flex-1 py-2 rounded-xl border text-xs font-bold capitalize cursor-pointer ${
                        orgType === t ? 'bg-[#3D172D] text-white border-[#3D172D]' : 'bg-[#FFF8F4] text-[#756873] border-[#E8DDE4]'
                      }`}
                    >
                      {t} Admin
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Administrator Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
                <input
                  type="email"
                  placeholder="Institutional Email (.edu / district)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
                <input
                  type="text"
                  placeholder={orgType === 'district' ? 'School District Name' : 'School Name'}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
                <input
                  type="text"
                  placeholder="Title (e.g. Principal / Superintendent)"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full text-xs font-extrabold text-white bg-[#3D172D] hover:bg-[#FF319F] hover:text-[#3D172D] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span>{loading ? 'Submitting Request...' : 'Request School / District Admin Demo'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleTeacherOrBusinessSignup} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={track === 'teacher' ? 'Ms. Sarah Lin' : 'Jordan Taylor'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>
              </div>

              {track === 'teacher' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-[#3D172D]">School</label>
                    <button
                      type="button"
                      onClick={() => {
                        setSchoolNotListed((prev) => !prev);
                        setSelectedSchool(null);
                      }}
                      className="text-[11px] font-bold text-[#FF319F] hover:underline cursor-pointer"
                    >
                      {schoolNotListed ? 'Search existing schools' : "My school isn't listed"}
                    </button>
                  </div>
                  {schoolNotListed ? (
                    <input
                      type="text"
                      placeholder="Enter your school name"
                      value={customSchoolName}
                      onChange={(e) => setCustomSchoolName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  ) : (
                    <div className="space-y-1.5">
                      <div className="relative">
                        <Search className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search Oakridge High, Maple Creek..."
                          value={selectedSchool ? selectedSchool.name : schoolQuery}
                          onChange={(e) => {
                            setSelectedSchool(null);
                            setSchoolQuery(e.target.value);
                          }}
                          className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                        />
                      </div>
                      {!selectedSchool && schoolResults.length > 0 && (
                        <div className="max-h-28 overflow-y-auto rounded-xl border border-[#E8DDE4] divide-y divide-[#F5EFF2]">
                          {schoolResults.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setSelectedSchool(s);
                                setSchoolQuery(s.name);
                              }}
                              className="w-full text-left px-3 py-2 text-xs hover:bg-[#FFF8F4] cursor-pointer flex justify-between"
                            >
                              <span className="font-bold text-[#3D172D]">{s.name}</span>
                              {s.city && <span className="text-[#756873]">{s.city}</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <p className="text-[11px] text-[#756873]">
                    Self-serve signup creates an isolated free teacher workspace. To join an existing managed school tenant, accept an invite from your school admin.
                  </p>
                </div>
              ) : (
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
              )}

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">
                  {track === 'teacher' ? 'School Email' : 'Work Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder={track === 'teacher' ? 'teacher@school.edu' : 'name@company.com'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Password (min 8 chars)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    placeholder="Create a strong password"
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
                disabled={loading}
                className="w-full py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-[1.01] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>
                  {loading
                    ? 'Creating Account...'
                    : track === 'teacher'
                    ? 'Create Free Teacher Account'
                    : 'Continue to Workspace Onboarding'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Learning Platform</p>
      </footer>
    </div>
  );
};
