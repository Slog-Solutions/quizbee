import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { ArrowRight, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#3D172D] text-white pt-16 pb-12 border-t border-[#3D172D]/80 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Pre-footer Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2B1020] via-[#3D172D] to-[#4D1C39] border border-white/10 p-8 sm:p-12 mb-16 shadow-2xl">
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-xl text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF319F]/20 text-[#FFC48A] text-xs font-bold uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ready for Active Classroom Learning?</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Turn every lecture into active participation &amp; measurable mastery.
              </h2>
              <p className="text-[#FFC48A]/90 text-sm sm:text-base mt-2">
                Give Administrators oversight &amp; authorization control, Teachers a 21-type authoring studio,
                and Students an inspiring learning hub.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-lg shadow-[#FF319F]/30 hover:scale-105 transition-all"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/join/QUIZ88"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-full text-sm font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-all"
              >
                Try Live PIN: QUIZ88
              </Link>
            </div>
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          <div className="col-span-2 md:col-span-1 space-y-4">
            <Logo variant="white" size="md" />
            <p className="text-xs text-[#E8DDE4]/80 leading-relaxed">
              School and college learning platform combining AI quiz creation, sequential courses,
              homework assignments, live sessions, and fair accessibility tools.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#FFC48A]">
              <ShieldCheck className="w-4 h-4 text-[#FF319F]" />
              <span>Admin-Governed Teacher Rights</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#FFC48A] uppercase tracking-wider mb-4">
              Campus Portals
            </h3>
            <ul className="space-y-2.5 text-xs text-[#E8DDE4]/90">
              <li><Link to="/admin" className="hover:text-[#FF319F] transition-colors">Admin Governance Portal</Link></li>
              <li><Link to="/admin/progress" className="hover:text-[#FF319F] transition-colors">Campus Progress Analytics</Link></li>
              <li><Link to="/teacher" className="hover:text-[#FF319F] transition-colors">Teacher Studio Overview</Link></li>
              <li><Link to="/learn" className="hover:text-[#FF319F] transition-colors">Student Learning Hub</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#FFC48A] uppercase tracking-wider mb-4">
              Teacher Tools
            </h3>
            <ul className="space-y-2.5 text-xs text-[#E8DDE4]/90">
              <li><Link to="/teacher/library" className="hover:text-[#FF319F] transition-colors">21-Type Quiz &amp; Lesson Library</Link></li>
              <li><Link to="/teacher/courses" className="hover:text-[#FF319F] transition-colors">Sequential Courses</Link></li>
              <li><Link to="/teacher/classes" className="hover:text-[#FF319F] transition-colors">Classes &amp; Join Codes</Link></li>
              <li><Link to="/teacher/assignments" className="hover:text-[#FF319F] transition-colors">Assignments &amp; Due Dates</Link></li>
              <li><Link to="/teacher/reports" className="hover:text-[#FF319F] transition-colors">Reports &amp; Manual Grading</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#FFC48A] uppercase tracking-wider mb-4">
              Student Access
            </h3>
            <ul className="space-y-2.5 text-xs text-[#E8DDE4]/90">
              <li><Link to="/join" className="hover:text-[#FF319F] transition-colors">Join Live Quiz by PIN</Link></li>
              <li><Link to="/join/class" className="hover:text-[#FF319F] transition-colors">Join Class by Code</Link></li>
              <li><Link to="/learn/history" className="hover:text-[#FF319F] transition-colors">Grades &amp; Completion History</Link></li>
              <li><Link to="/learn/profile" className="hover:text-[#FF319F] transition-colors">Accessibility Accommodations</Link></li>
              <li className="flex items-center gap-1.5 text-emerald-400 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>3-Role RBAC Active</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8DDE4]/60">
          <p>© {new Date().getFullYear()} Quizbee School &amp; College Learning Platform.</p>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-white transition-colors">Demo Logins</Link>
            <Link to="/signup" className="hover:text-white transition-colors">Sign Up</Link>
            <Link to="/join" className="hover:text-white transition-colors">Live Join</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
