import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Menu, Bell, Sparkles, ShieldCheck } from 'lucide-react';

interface AppHeaderProps {
  onToggleSidebar?: () => void;
  title?: string;
  subtitle?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ onToggleSidebar, title, subtitle }) => {
  const { currentUser, sessions, resources } = useQuizbee();
  const [notifOpen, setNotifOpen] = useState(false);

  const liveCount = Object.values(sessions).filter((s) => s.status !== 'completed').length;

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

      {/* Right: Scoped Trainer Controls */}
      <div className="flex items-center gap-2.5">
        <div
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFF8F4] border border-[#E8DDE4] text-[#3D172D]"
          title="Authenticated RBAC Role"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#FF319F]" />
          <span className="capitalize">{currentUser?.role}</span>
        </div>

        <Link
          to="/trainer/ai-studio"
          className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FF319F] bg-[#FFF8F4] border border-[#FF319F]/30 hover:bg-[#FF319F]/10 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Studio</span>
        </Link>

        <div className="relative">
          <button
            onClick={() => setNotifOpen((prev) => !prev)}
            title="Trainer Workspace Notifications"
            className="relative p-2 rounded-lg text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF319F]"></span>
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-[#E8DDE4] shadow-xl p-3 space-y-2 z-50 text-xs">
              <div className="flex items-center justify-between border-b border-[#F5EFF2] pb-2">
                <span className="font-black text-[#3D172D]">Trainer Alerts</span>
                <button onClick={() => setNotifOpen(false)} className="text-[#756873] hover:text-[#3D172D] cursor-pointer">
                  ✕
                </button>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4]">
                <p className="font-bold text-[#3D172D]">{liveCount} Active Live Session(s)</p>
                <p className="text-[11px] text-[#756873]">Real-time Socket.io room sync enabled.</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F5EFF2]">
                <p className="font-bold text-[#3D172D]">{resources.length} Authoring Resources</p>
                <p className="text-[11px] text-[#756873]">All published quizzes active in catalog.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
