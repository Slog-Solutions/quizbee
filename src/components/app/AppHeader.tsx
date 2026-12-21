import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, Sparkles, Radio, Lock, ShieldCheck } from 'lucide-react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';

interface AppHeaderProps {
  onToggleSidebar?: () => void;
  title: string;
  subtitle?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ onToggleSidebar, title, subtitle }) => {
  const { currentUser } = useQuizbee();
  const canCreateQuiz = usePermission('content.create');
  const canUseAi = usePermission('ai.generate');
  const isPending = currentUser?.role === 'teacher' && currentUser?.approvalStatus === 'pending';

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#E8DDE4] px-4 md:px-8 py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="md:hidden p-2 rounded-xl border border-[#E8DDE4] text-[#3D172D] hover:bg-[#FFF8F4] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-lg md:text-xl font-black text-[#3D172D] truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-[#756873] truncate">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {currentUser?.role === 'teacher' && !canCreateQuiz && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              {isPending ? 'Pending Admin Approval' : 'Quiz Creation Disabled'}
            </span>
          )}

          {canUseAi && (
            <Link
              to="/teacher/ai"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Studio</span>
            </Link>
          )}

          <Link
            to="/teacher/sessions"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF8F4] hover:bg-[#FCEFF7] text-[#3D172D] border border-[#E8DDE4] text-xs font-bold transition-colors"
          >
            <Radio className="w-3.5 h-3.5 text-[#FF319F]" />
            <span className="hidden sm:inline">Live Sessions</span>
          </Link>

          {currentUser?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Admin</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
