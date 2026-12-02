import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { ArrowRight, Shield, CheckCircle, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#3D172D] text-white pt-16 pb-12 border-t border-[#3D172D]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Pre-footer Callout Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2B1020] via-[#3D172D] to-[#4D1C39] border border-white/10 p-8 sm:p-12 mb-16 shadow-2xl">
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-xl text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF319F]/20 text-[#FFC48A] text-xs font-bold uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ready for the Next Generation of Workplace Learning?</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Turn passive training into active, measurable retention.
              </h2>
              <p className="text-[#FFC48A]/90 text-sm sm:text-base mt-2">
                Join 1,200+ forward-thinking organizations delivering AI-powered onboarding, compliance, and product enablement.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-lg shadow-[#FF319F]/30 hover:scale-105 transition-all"
              >
                <span>Start Free 14-Day Trial</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-full text-sm font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-all"
              >
                Book Enterprise Demo
              </Link>
            </div>
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          {/* Col 1: Brand Info */}
          <div className="col-span-2 lg:col-span-1 space-y-4">
            <Logo variant="white" size="md" />
            <p className="text-xs text-[#E8DDE4]/80 leading-relaxed">
              Quizbee is the enterprise learning & engagement platform that combines generative AI authoring, real-time gamified participation, and audit-grade analytics.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#FFC48A]">
              <Shield className="w-4 h-4 text-[#FF319F]" />
              <span>SOC2 Type II & GDPR Certified</span>
            </div>
          </div>

          {/* Col 2: Product */}
          <div>
            <h3 className="text-xs font-bold text-[#FFC48A] uppercase tracking-wider mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-xs text-[#E8DDE4]/90">
              <li><Link to="/trainer/ai-studio" className="hover:text-[#FF319F] transition-colors">AI Content Studio</Link></li>
              <li><Link to="/trainer/library" className="hover:text-[#FF319F] transition-colors">Assessment & Quiz Editor</Link></li>
              <li><Link to="/trainer/courses" className="hover:text-[#FF319F] transition-colors">Learning Pathways</Link></li>
              <li><Link to="/host/QUIZ88" className="hover:text-[#FF319F] transition-colors">Live Session Host Room</Link></li>
              <li><Link to="/join" className="hover:text-[#FF319F] transition-colors">Learner Player & Lobby</Link></li>
              <li><Link to="/trainer/reports" className="hover:text-[#FF319F] transition-colors">Executive Analytics & Reports</Link></li>
              <li><Link to="/trainer/roleplay" className="hover:text-[#FF319F] transition-colors">AI Roleplay Simulations</Link></li>
            </ul>
          </div>

          {/* Col 3: Solutions */}
          <div>
            <h3 className="text-xs font-bold text-[#FFC48A] uppercase tracking-wider mb-4">
              Solutions
            </h3>
            <ul className="space-y-2.5 text-xs text-[#E8DDE4]/90">
              <li><Link to="/solutions/employee-onboarding" className="hover:text-[#FF319F] transition-colors">Employee Onboarding</Link></li>
              <li><Link to="/solutions/compliance-training" className="hover:text-[#FF319F] transition-colors">Compliance & Security</Link></li>
              <li><Link to="/solutions/sales-enablement" className="hover:text-[#FF319F] transition-colors">Sales Enablement</Link></li>
              <li><Link to="/solutions/product-training" className="hover:text-[#FF319F] transition-colors">Product Certification</Link></li>
              <li><Link to="/solutions/team-engagement" className="hover:text-[#FF319F] transition-colors">Team Engagement</Link></li>
              <li><Link to="/pricing" className="hover:text-[#FF319F] transition-colors">Enterprise Pricing</Link></li>
            </ul>
          </div>

          {/* Col 4: Resources */}
          <div>
            <h3 className="text-xs font-bold text-[#FFC48A] uppercase tracking-wider mb-4">
              Resources
            </h3>
            <ul className="space-y-2.5 text-xs text-[#E8DDE4]/90">
              <li><Link to="/resources/blog" className="hover:text-[#FF319F] transition-colors">L&D Blog & Insights</Link></li>
              <li><Link to="/resources/webinars" className="hover:text-[#FF319F] transition-colors">Webinars & Masterclasses</Link></li>
              <li><Link to="/customers" className="hover:text-[#FF319F] transition-colors">Customer Case Studies</Link></li>
              <li><Link to="/help" className="hover:text-[#FF319F] transition-colors">Help Center & FAQs</Link></li>
              <li><Link to="/admin/integrations" className="hover:text-[#FF319F] transition-colors">LMS & SSO Integrations</Link></li>
            </ul>
          </div>

          {/* Col 5: Company & Legal */}
          <div>
            <h3 className="text-xs font-bold text-[#FFC48A] uppercase tracking-wider mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-xs text-[#E8DDE4]/90">
              <li><Link to="/about" className="hover:text-[#FF319F] transition-colors">About Quizbee</Link></li>
              <li><Link to="/contact" className="hover:text-[#FF319F] transition-colors">Contact Sales</Link></li>
              <li><Link to="/privacy" className="hover:text-[#FF319F] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#FF319F] transition-colors">Terms of Service</Link></li>
              <li className="flex items-center gap-1.5 text-emerald-400">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>All Systems Operational</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8DDE4]/60">
          <p>© {new Date().getFullYear()} Quizbee Inc. All rights reserved. Built for high-impact workplace training.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Security</Link>
            <Link to="/help" className="hover:text-white transition-colors">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

