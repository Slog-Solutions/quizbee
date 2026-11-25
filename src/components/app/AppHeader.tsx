import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import {
  Menu,
  Radio,
  ExternalLink,
  Bell,
  Sparkles,
  RotateCcw,
  Hash,
  ShieldCheck,
} from 'lucide-react';

interface AppHeaderProps {
  onToggleSidebar?: () => void;
  title?: string;
  subtitle?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ onToggleSidebar, title, subtitle }) => {
  const { resetDemoData, currentUser } = useQuizbee();
  const [quickCode, setQuickCode] = useState('');
  const navigate = useNavigate();

  const handleQuickJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickCode.trim()) {
      navigate(`/join/${quickCode.trim().toUpperCase()}`);
    } else {
      navigate('/join');
    }
  };

  return (
    <header className="h-16 bg-white border-b border-[#E8DDE4] px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-lg text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div>
          {title && <h1 className="text-base sm:text-lg font-bold text-[#3D172D] leading-tight">{title}</h1>}
          {subtitle && <p className="text-xs text-[#756873] hidden sm:block">{subtitle}</p>}
        </div>
      </div>

      {/* Right: Quick actions cluster */}
      <div className="flex items-center gap-2.5">
        {/* Reset Demo Data Button */}
        <button
          onClick={resetDemoData}
          title="Reset Workspace to Clean Demo State"
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#756873] bg-[#F5EFF2] hover:text-[#3D172D] hover:bg-[#E8DDE4] transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Sample Data</span>
        </button>

        {/* Live Session Quick Link */}
        <Link
          to="/host/QUIZ88"
          title="Open Live Host Control Room demo"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping"></span>
          <Radio className="w-3.5 h-3.5 text-rose-600" />
          <span>Live Host Room (PIN: QUIZ88)</span>
        </Link>

        {/* Quick Join input */}
        <form onSubmit={handleQuickJoin} className="hidden lg:flex items-center relative">
          <div className="relative">
            <Hash className="w-3 h-3 text-[#756873] absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Join PIN"
              value={quickCode}
              onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
              maxLength={8}
              className="w-28 pl-6 pr-2 py-1 text-xs font-bold uppercase rounded-lg bg-[#F5EFF2] border border-[#E8DDE4] focus:outline-none focus:border-[#FF319F] focus:bg-white text-[#21151E]"
            />
          </div>
        </form>

        {/* Active RBAC Role Badge (Replaces unauthenticated RoleSwitcher) */}
        <div
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFF8F4] border border-[#E8DDE4] text-[#3D172D]"
          title="Authenticated RBAC Role"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#FF319F]" />
          <span className="capitalize">{currentUser?.role || 'guest'}</span>
        </div>

        {/* AI Studio Shortcut */}
        <Link
          to="/app/ai-studio"
          className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#FF319F] bg-[#FFF8F4] border border-[#FF319F]/30 hover:bg-[#FF319F]/10 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Studio</span>
        </Link>

        {/* Learner Portal Link */}
        <Link
          to="/learn"
          title="Switch to Learner View"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
        >
          <span>Learner Portal</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#756873]" />
        </Link>

        {/* Notifications Icon */}
        <button
          title="3 notifications"
          className="relative p-2 rounded-lg text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF319F]"></span>
        </button>
      </div>
    </header>
  );
};

