import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { ROLE_PORTAL, ROLE_LABEL } from '../../../shared/roles';
import {
  Menu,
  X,
  ArrowRight,
  Hash,
  LogOut,
  Sparkles,
  BookOpen,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickCode, setQuickCode] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, currentUser, logout } = useQuizbee();

  const portalPath = currentUser?.role ? ROLE_PORTAL[currentUser.role] : '/login';
  const roleLabel = currentUser?.role ? ROLE_LABEL[currentUser.role] : 'Sign In';

  const handleQuickJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (cleaned) {
      navigate(`/join/${cleaned}`);
    } else {
      navigate('/join');
    }
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E8DDE4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Brand & Primary Campus Links */}
          <div className="flex items-center gap-8">
            <Logo size="md" />

            <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold text-[#21151E]">
              <a
                href="/#workspace"
                className="px-3 py-2 rounded-lg hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>Features</span>
              </a>
              <a
                href="/#portals"
                className="px-3 py-2 rounded-lg hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors"
              >
                3 Portals
              </a>
              <a
                href="/#use-cases"
                className="px-3 py-2 rounded-lg hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors"
              >
                Classrooms
              </a>
              <a
                href="/#pricing"
                className="px-3 py-2 rounded-lg hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors font-bold text-[#3D172D]"
              >
                Pricing (₹)
              </a>
              <Link
                to="/join/class"
                className="px-3 py-2 rounded-lg hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                <span>Join Class</span>
              </Link>
            </nav>
          </div>

          {/* Right Quick PIN + Auth CTAs */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <form onSubmit={handleQuickJoin} className="hidden md:flex items-center">
              <div className="relative flex items-center">
                <Hash className="w-3.5 h-3.5 text-[#756873] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
                  placeholder="Enter Quiz PIN"
                  maxLength={10}
                  className="w-36 pl-8 pr-14 py-1.5 rounded-full text-xs font-mono font-bold bg-[#F5EFF2] border border-[#E8DDE4] text-[#3D172D] placeholder:text-[#756873] placeholder:font-sans focus:outline-none focus:border-[#FF319F] focus:bg-white transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#3D172D] text-white hover:bg-[#FF319F] transition-colors cursor-pointer"
                >
                  Join
                </button>
              </div>
            </form>

            {isAuthenticated && currentUser ? (
              <>
                <Link
                  to={portalPath}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FFC48A]/50 border border-[#FFC48A] hover:bg-[#FFC48A] transition-colors"
                >
                  <span>{roleLabel} Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="p-2 rounded-full border border-[#E8DDE4] text-[#756873] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-[#3D172D] bg-[#FFC48A]/40 border border-[#FFC48A] hover:bg-[#FFC48A] transition-colors"
                >
                  <span>Sign In</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center px-5 py-2 rounded-full text-xs sm:text-sm font-extrabold text-[#3D172D] bg-[#FF319F] shadow-sm shadow-[#FF319F]/30 hover:bg-[#ff4aa8] hover:shadow-md hover:scale-105 transition-all"
                >
                  Get Started
                </Link>
              </>
            )}

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-[#3D172D] hover:bg-[#F5EFF2] transition-colors cursor-pointer"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E8DDE4] bg-white px-4 pt-3 pb-6 space-y-4">
          <form onSubmit={handleQuickJoin} className="flex gap-2">
            <input
              type="text"
              placeholder="Enter Live Quiz PIN (e.g. QUIZ88)"
              value={quickCode}
              onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
              className="flex-1 px-3 py-2 text-sm rounded-xl bg-[#F5EFF2] border border-[#E8DDE4]"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-bold rounded-xl bg-[#3D172D] text-white"
            >
              Join
            </button>
          </form>

          <div className="space-y-1 pt-2 border-t border-[#F5EFF2] text-sm font-bold text-[#21151E]">
            <a
              href="/#workspace"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg hover:bg-[#F5EFF2]"
            >
              Features &amp; 21 Question Types
            </a>
            <a
              href="/#portals"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg hover:bg-[#F5EFF2]"
            >
              Admin, Teacher &amp; Learner Portals
            </a>
            <Link
              to="/join/class"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg hover:bg-[#F5EFF2]"
            >
              Join Class by Code
            </Link>
            <Link
              to={portalPath}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-[#FF319F] bg-[#FFF8F4]"
            >
              {isAuthenticated ? `Open ${roleLabel} Portal →` : 'Sign In / Demo Accounts →'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
