import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { UserRole } from '../../types';
import {
  Building2,
  UserCheck,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  Users2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export const OnboardingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { updateCurrentUser, addGroup, addToast, currentUser } = useQuizbee();

  const [step, setStep] = useState<number>(1);

  // State preserved across steps
  const [companyName, setCompanyName] = useState(searchParams.get('company') || 'Acme Technologies Inc.');
  const [companyDomain, setDomain] = useState('acmecloud.internal');
  const [companySize, setCompanySize] = useState('250-1,000 Employees');
  const [industry, setIndustry] = useState('Technology & SaaS');

  const [selectedRole, setSelectedRole] = useState<UserRole>('learner');
  const [fullName, setFullName] = useState(currentUser?.name || 'Alex Rivera');
  const [jobTitle, setJobTitle] = useState(currentUser?.jobTitle || 'Team Member');
  const [department, setDepartment] = useState(currentUser?.department || 'Engineering');

  const [teamName, setTeamName] = useState('Global Onboarding Cohort');
  const [inviteEmails, setInviteEmails] = useState('colleague1@acme.com, colleague2@acme.com');

  const handleFinishOnboarding = () => {
    // 1. Update user profile fields (role remains governed by RBAC / server)
    updateCurrentUser({
      name: fullName,
      organizationName: companyName,
      department,
      jobTitle,
    });

    // 2. Create initial team if user has creator clearance
    if (teamName.trim() && ['admin', 'trainer', 'manager'].includes(currentUser?.role || 'learner')) {
      addGroup({
        name: teamName.trim(),
        code: teamName.substring(0, 4).toUpperCase() + '-26',
        department,
        description: `Created during ${companyName} setup.`,
        color: '#FF319F',
      });
    }

    addToast({
      type: 'success',
      title: 'Workspace Initialized!',
      message: `Welcome to Quizbee, ${fullName}! Your ${companyName} profile is ready.`,
    });

    const role = currentUser?.role || 'learner';
    navigate(
      role === 'admin'
        ? '/admin'
        : role === 'trainer'
        ? '/trainer'
        : role === 'manager'
        ? '/manager'
        : '/learn'
    );
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between p-4 sm:p-8">
      {/* Header */}
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between pb-6 border-b border-[#E8DDE4]">
        <Logo size="md" />
        <div className="flex items-center gap-2 text-xs font-bold text-[#756873]">
          <span>Step {step} of 4</span>
          <div className="flex gap-1.5 ml-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`w-6 h-1.5 rounded-full transition-all ${
                  i <= step ? 'bg-[#FF319F]' : 'bg-[#E8DDE4]'
                }`}
              />
            ))}
          </div>
        </div>
      </header>

      {/* Main Multi-Step Box */}
      <main className="flex-1 flex items-center justify-center py-8">
        <div className="max-w-xl w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 space-y-6 animate-in zoom-in-95">
          {/* STEP 1: COMPANY PROFILE */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF319F]">
                  Step 1: Organization Setup
                </span>
                <h2 className="text-2xl font-black text-[#3D172D]">
                  Tell us about your company
                </h2>
                <p className="text-xs text-[#756873]">
                  We will configure your private tenant with dedicated encryption and role management.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Company Legal Name</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Company Size</label>
                    <select
                      value={companySize}
                      onChange={(e) => setCompanySize(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    >
                      <option>10-50 Employees</option>
                      <option>50-250 Employees</option>
                      <option>250-1,000 Employees</option>
                      <option>1,000-5,000 Employees</option>
                      <option>5,000+ Enterprise</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Industry</label>
                    <select
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    >
                      <option>Technology & SaaS</option>
                      <option>Financial Services & Banking</option>
                      <option>Healthcare & Life Sciences</option>
                      <option>Retail & Consumer Goods</option>
                      <option>Manufacturing & Supply Chain</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#F5EFF2]">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
                >
                  <span>Continue to Role Selection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: ROLE SELECTION */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF319F]">
                  Step 2: Corporate Role
                </span>
                <h2 className="text-2xl font-black text-[#3D172D]">
                  How will you primarily use Quizbee?
                </h2>
                <p className="text-xs text-[#756873]">
                  Select your primary role. You can always switch or assign more roles later.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    role: 'trainer' as UserRole,
                    title: 'Senior Trainer / Author',
                    desc: 'Create AI-assisted quizzes, slides, and host live sessions.',
                    icon: <GraduationCap className="w-5 h-5 text-emerald-600" />,
                  },
                  {
                    role: 'admin' as UserRole,
                    title: 'Organization Admin',
                    desc: 'Manage company members, billing, SSO, and compliance.',
                    icon: <ShieldCheck className="w-5 h-5 text-[#FF319F]" />,
                  },
                  {
                    role: 'manager' as UserRole,
                    title: 'Department Manager',
                    desc: 'Track team compliance, cohort accuracy, and completion.',
                    icon: <Briefcase className="w-5 h-5 text-amber-600" />,
                  },
                  {
                    role: 'learner' as UserRole,
                    title: 'Employee / Learner',
                    desc: 'Take assigned learning tracks, join games, and earn certificates.',
                    icon: <UserCheck className="w-5 h-5 text-blue-600" />,
                  },
                ].map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => setSelectedRole(item.role)}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      selectedRole === item.role
                        ? 'border-[#FF319F] bg-[#FFF8F4] ring-2 ring-[#FF319F]/20'
                        : 'border-[#E8DDE4] hover:bg-[#F5EFF2]'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-white border border-[#E8DDE4] w-fit mb-2">
                      {item.icon}
                    </div>
                    <h3 className="text-xs font-bold text-[#3D172D] mb-1">{item.title}</h3>
                    <p className="text-[11px] text-[#756873] leading-snug">{item.desc}</p>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#F5EFF2]">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-xs font-bold text-[#756873]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
                >
                  <span>Continue to Profile</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: USER PROFILE */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF319F]">
                  Step 3: Personal Profile
                </span>
                <h2 className="text-2xl font-black text-[#3D172D]">
                  Set up your profile details
                </h2>
                <p className="text-xs text-[#756873]">
                  This is how you will appear to teammates and in live session leaderboards.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Your Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Job Title</label>
                    <input
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Department</label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#F5EFF2]">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-xs font-bold text-[#756873]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
                >
                  <span>Continue to Team Roster</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: TEAM SETUP & INVITES */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF319F]">
                  Step 4: Initial Team Cohort
                </span>
                <h2 className="text-2xl font-black text-[#3D172D]">
                  Create your first team & invite teammates
                </h2>
                <p className="text-xs text-[#756873]">
                  Optional: You can skip this step or invite colleagues to try your first activity.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Initial Cohort / Team Name</label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">
                    Invite Teammates (Comma-separated emails)
                  </label>
                  <textarea
                    rows={3}
                    value={inviteEmails}
                    onChange={(e) => setInviteEmails(e.target.value)}
                    placeholder="alex@company.com, sarah@company.com"
                    className="w-full p-3 text-xs font-medium rounded-xl border border-[#E8DDE4]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#F5EFF2]">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-4 py-2 text-xs font-bold text-[#756873]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinishOnboarding}
                  className="inline-flex items-center gap-2 px-8 py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-105 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-[#3D172D]" />
                  <span>Launch Quizbee Workspace</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Enterprise Platform</p>
      </footer>
    </div>
  );
};

