import React from 'react';
import { Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Menu, Bell, Sparkles, ShieldCheck } from 'lucide-react';

interface AppHeaderProps {
  onToggleSidebar?: () => void;
  title?: string;
  subtitle?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ onToggleSidebar, title, subtitle }) => {
  const { currentUser } = useQuizbee();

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

        <button
          title="Notifications"
          className="relative p-2 rounded-lg text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF319F]"></span>
        </button>
      </div>
    </header>
  );
};
