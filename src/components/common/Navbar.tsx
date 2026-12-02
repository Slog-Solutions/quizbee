import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import {
  ChevronDown,
  Menu,
  X,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Boxes,
  Users2,
  BookOpen,
  Video,
  HelpCircle,
  Hash,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickCode, setQuickCode] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, currentUser } = useQuizbee();

  const portalPath = !isAuthenticated
    ? '/login'
    : currentUser?.role === 'admin'
    ? '/admin'
    : currentUser?.role === 'trainer'
    ? '/trainer'
    : currentUser?.role === 'manager'
    ? '/manager'
    : '/learn';

  const handleQuickJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickCode.trim()) {
      navigate(`/join/${quickCode.trim().toUpperCase()}`);
    } else {
      navigate('/join');
    }
  };

  const solutions = [
    {
      title: 'Employee Onboarding',
      desc: 'Accelerate 30-day new hire ramp and culture integration',
      path: '/solutions/employee-onboarding',
      icon: <Users2 className="w-4 h-4 text-[#FF319F]" />,
    },
    {
      title: 'Compliance & Security',
      desc: 'Turn annual SOC2 & HIPAA audits into 98% voluntary completion',
      path: '/solutions/compliance-training',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-600" />,
    },
    {
      title: 'Sales Enablement',
      desc: 'Weekly product mastery sprints & objection battlecards',
      path: '/solutions/sales-enablement',
      icon: <TrendingUp className="w-4 h-4 text-[#FFC48A]" />,
    },
    {
      title: 'Product Training',
      desc: 'Certify teams on complex SaaS releases in minutes',
      path: '/solutions/product-training',
      icon: <Boxes className="w-4 h-4 text-purple-600" />,
    },
    {
      title: 'Team Engagement',
      desc: 'Gamified town halls, live challenges & global offsites',
      path: '/solutions/team-engagement',
      icon: <Sparkles className="w-4 h-4 text-amber-500" />,
    },
  ];

  const resources = [
    {
      title: 'L&D Insights Blog',
      desc: 'Modern workplace training playbooks and benchmarks',
      path: '/resources/blog',
      icon: <BookOpen className="w-4 h-4 text-[#FF319F]" />,
    },
    {
      title: 'Webinars & Masterclasses',
      desc: 'Live expert sessions and on-demand video recordings',
      path: '/resources/webinars',
      icon: <Video className="w-4 h-4 text-indigo-600" />,
    },
    {
      title: 'Help & Documentation',
      desc: 'Guides, API reference, SSO setup, and best practices',
      path: '/help',
      icon: <HelpCircle className="w-4 h-4 text-teal-600" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E8DDE4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Left: Brand Logo */}
          <div className="flex items-center gap-8">
            <Logo size="md" />

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1">
              {/* Solutions Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setSolutionsOpen(true)}
                onMouseLeave={() => setSolutionsOpen(false)}
              >
                <button
                  onClick={() => setSolutionsOpen(!solutionsOpen)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-[#21151E] hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors"
                >
                  Solutions
                  <ChevronDown className={`w-4 h-4 text-[#756873] transition-transform ${solutionsOpen ? 'rotate-180' : ''}`} />
                </button>

                {solutionsOpen && (
                  <div className="absolute top-full left-0 w-84 pt-2 z-50">
                    <div className="bg-white rounded-2xl border border-[#E8DDE4] shadow-2xl p-2.5 space-y-1">
                      <div className="px-3 py-1.5 text-[11px] font-bold text-[#756873] uppercase tracking-wider">
                        Use Cases & Playbooks
                      </div>
                      {solutions.map((item) => (
                        <Link
                          key={item.title}
                          to={item.path}
                          onClick={() => setSolutionsOpen(false)}
                          className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#FFF8F4] group transition-colors"
                        >
                          <div className="p-2 rounded-lg bg-[#F5EFF2] group-hover:bg-white border border-[#E8DDE4] shrink-0 mt-0.5">
                            {item.icon}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#756873] leading-snug">{item.desc}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Platform */}
              <Link
                to="/platform"
                className="px-3 py-2 rounded-lg text-sm font-semibold text-[#21151E] hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors"
              >
                Platform
              </Link>

              {/* Pricing */}
              <Link
                to="/pricing"
                className="px-3 py-2 rounded-lg text-sm font-semibold text-[#21151E] hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors"
              >
                Pricing
              </Link>

              {/* Customers */}
              <Link
                to="/customers"
                className="px-3 py-2 rounded-lg text-sm font-semibold text-[#21151E] hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors"
              >
                Customers
              </Link>

              {/* Resources Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setResourcesOpen(true)}
                onMouseLeave={() => setResourcesOpen(false)}
              >
                <button
                  onClick={() => setResourcesOpen(!resourcesOpen)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-[#21151E] hover:text-[#FF319F] hover:bg-[#F5EFF2] transition-colors"
                >
                  Resources
                  <ChevronDown className={`w-4 h-4 text-[#756873] transition-transform ${resourcesOpen ? 'rotate-180' : ''}`} />
                </button>

                {resourcesOpen && (
                  <div className="absolute top-full left-0 w-80 pt-2 z-50">
                    <div className="bg-white rounded-2xl border border-[#E8DDE4] shadow-2xl p-2.5 space-y-1">
                      <div className="px-3 py-1.5 text-[11px] font-bold text-[#756873] uppercase tracking-wider">
                        Knowledge & Events
                      </div>
                      {resources.map((item) => (
                        <Link
                          key={item.title}
                          to={item.path}
                          onClick={() => setResourcesOpen(false)}
                          className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#FFF8F4] group transition-colors"
                        >
                          <div className="p-2 rounded-lg bg-[#F5EFF2] group-hover:bg-white border border-[#E8DDE4] shrink-0 mt-0.5">
                            {item.icon}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#756873]">{item.desc}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-3">
            {/* Quick Join Code Form */}
            <form onSubmit={handleQuickJoin} className="hidden md:flex items-center relative">
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-[#756873] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Enter Code (e.g. QUIZ88)"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  className="w-44 pl-7 pr-12 py-1.5 text-xs font-semibold tracking-wider uppercase rounded-full bg-[#F5EFF2] border border-[#E8DDE4] focus:outline-none focus:border-[#FF319F] focus:bg-white text-[#21151E] placeholder:text-[#756873] placeholder:normal-case transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-1 top-1/2 -translate-y-1/2 px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-[#3D172D] text-white hover:bg-[#FF319F] hover:text-[#3D172D] transition-colors"
                >
                  Join
                </button>
              </div>
            </form>

            {/* Sign In / Role Portal */}
            <Link
              to={portalPath}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#3D172D] bg-[#FFC48A]/40 border border-[#FFC48A] hover:bg-[#FFC48A] transition-colors"
            >
              <span>{isAuthenticated ? `${currentUser?.role?.toUpperCase()} Portal` : 'Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {/* Primary CTA */}
            <Link
              to="/signup"
              className="inline-flex items-center justify-center px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold text-[#3D172D] bg-[#FF319F] shadow-sm shadow-[#FF319F]/30 hover:bg-[#ff4aa8] hover:shadow-md hover:shadow-[#FF319F]/40 transition-all"
            >
              Start Free Trial
            </Link>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E8DDE4] bg-white px-4 pt-3 pb-6 space-y-4">
          <form onSubmit={handleQuickJoin} className="flex gap-2">
            <input
              type="text"
              placeholder="Enter 6-digit Join Code"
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

          <div className="sm:hidden py-1">
            <Link
              to={portalPath}
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#3D172D] bg-[#FFC48A]/40 border border-[#FFC48A]"
            >
              <span>{isAuthenticated ? `${currentUser?.role?.toUpperCase()} Portal` : 'Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-1 pt-2 border-t border-[#F5EFF2]">
            <Link
              to="/platform"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-[#21151E] rounded-lg hover:bg-[#F5EFF2]"
            >
              Platform Overview
            </Link>
            <Link
              to="/solutions"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-[#21151E] rounded-lg hover:bg-[#F5EFF2]"
            >
              Solutions
            </Link>
            <Link
              to="/pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-[#21151E] rounded-lg hover:bg-[#F5EFF2]"
            >
              Pricing & Plans
            </Link>
            <Link
              to="/customers"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-[#21151E] rounded-lg hover:bg-[#F5EFF2]"
            >
              Customer Stories
            </Link>
            <Link
              to="/resources"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-[#21151E] rounded-lg hover:bg-[#F5EFF2]"
            >
              Resources & Blog
            </Link>
            <Link
              to={portalPath}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-[#FF319F] rounded-lg bg-[#FFF8F4]"
            >
              {isAuthenticated ? `Open ${currentUser?.role?.toUpperCase()} Portal →` : 'Sign In to Portal →'}
            </Link>
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-semibold text-[#756873] rounded-lg hover:bg-[#F5EFF2]"
            >
              Sign In to Account
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

