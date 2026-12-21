import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { PlusCircle, LogOut, X, ShieldCheck, Lock } from 'lucide-react';
import { Logo } from '../common/Logo';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { teacherNavItems } from '../../config/nav/teacher';
import { ROLE_LABEL } from '../../../shared/roles';
import { CreateModal } from './CreateModal';

interface SidebarProps {
  onCloseMobile?: () => void;
  openCreateModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile, openCreateModal }) => {
  const { currentUser, logout, subscription, isPlanExhausted } = useQuizbee();
  const canCreate = usePermission('content.create');
  const navigate = useNavigate();
  const [localCreateOpen, setLocalCreateOpen] = useState(false);

  const isPendingTeacher = currentUser?.role === 'teacher' && currentUser?.approvalStatus === 'pending';
  const quizzesUsed = Number(subscription?.usage?.quizzes ?? 0);
  const quizzesLimit = Number(subscription?.limits?.quizzes ?? 0);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCreateClick = () => {
    if (onCloseMobile) onCloseMobile();
    if (openCreateModal) {
      openCreateModal();
    } else {
      setLocalCreateOpen(true);
    }
  };

  return (
    <>
      <aside className="w-64 h-screen flex flex-col bg-white border-r border-[#E8DDE4] shrink-0 select-none">
        <div className="p-4 border-b border-[#F5EFF2] flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
              {currentUser?.role === 'admin' ? 'Admin' : 'Teacher'}
            </span>
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="md:hidden p-1.5 rounded-lg text-[#756873] hover:bg-[#F5EFF2]"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-3 border-b border-[#F5EFF2] space-y-2">
          {isPlanExhausted ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-[11px] text-rose-900 space-y-2">
              <div className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <p className="font-extrabold">Plan Limit Consumed</p>
                  <p className="text-[10px] text-rose-700">
                    {quizzesUsed}/{quizzesLimit} quizzes used. Buy a plan again to unlock tools.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCloseMobile?.();
                  navigate('/teacher/billing');
                }}
                className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-extrabold cursor-pointer"
              >
                Buy / Renew Plan
              </button>
            </div>
          ) : canCreate ? (
            <button
              onClick={handleCreateClick}
              className="w-full py-2.5 px-3 rounded-xl bg-[#FF319F] hover:bg-[#E01C86] text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create Quiz or Lesson</span>
            </button>
          ) : isPendingTeacher ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-bold">Activate Teaching Workspace</p>
                  <p className="text-[10px] text-amber-700">
                    Start Free Starter Pack (₹0) or buy a plan via Razorpay, or await Admin approval.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCloseMobile?.();
                  navigate('/teacher/billing?welcome=1');
                }}
                className="w-full py-1.5 rounded-lg bg-[#3D172D] hover:bg-[#561D3E] text-white text-[10px] font-extrabold cursor-pointer"
              >
                Choose Free Pack / Buy Plan
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-800 flex items-start gap-2">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">Quiz Creation Restricted</p>
                <p className="text-[10px] text-amber-700">
                  Ask your campus administrator to enable quiz-making rights.
                </p>
              </div>
            </div>
          )}

          {subscription && !isPlanExhausted && (
            <NavLink
              to="/teacher/billing"
              onClick={onCloseMobile}
              className="block px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#E8DDE4] hover:border-[#FF319F] transition-colors"
            >
              <div className="flex items-center justify-between text-[10px] font-bold text-[#3D172D]">
                <span>{subscription.planName} Plan</span>
                <span className="font-mono text-[#FF319F]">
                  {quizzesUsed}/{quizzesLimit}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#F5EFF2] mt-1 overflow-hidden">
                <div
                  className="h-full bg-[#FF319F] rounded-full"
                  style={{
                    width: `${quizzesLimit > 0 ? Math.min(100, Math.round((quizzesUsed / quizzesLimit) * 100)) : 0}%`,
                  }}
                />
              </div>
            </NavLink>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-2">
            Faculty Studio
          </p>
          {teacherNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#3D172D] text-white font-bold shadow-xs'
                    : 'text-[#21151E] hover:bg-[#FFF8F4] hover:text-[#FF319F]'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}

          {currentUser?.role === 'admin' && (
            <div className="pt-4 mt-4 border-t border-[#F5EFF2]">
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#756873] mb-2">
                Governance
              </p>
              <NavLink
                to="/admin"
                onClick={onCloseMobile}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50/80 border border-rose-200 hover:bg-rose-100 transition-all"
              >
                <ShieldCheck className="w-4 h-4 text-rose-600" />
                <span>Admin Portal</span>
              </NavLink>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-[#F5EFF2]">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-[#FFF8F4]/70 border border-[#E8DDE4]/70">
            <img
              src={currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
              alt={currentUser?.name || 'Teacher'}
              className="w-9 h-9 rounded-full object-cover border-2 border-emerald-300 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#3D172D] truncate">{currentUser?.name || 'Instructor'}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 truncate">
                {currentUser?.role ? ROLE_LABEL[currentUser.role] : 'Teacher'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-[#756873] hover:text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {!openCreateModal && localCreateOpen && (
        <CreateModal isOpen={localCreateOpen} onClose={() => setLocalCreateOpen(false)} />
      )}
    </>
  );
};
