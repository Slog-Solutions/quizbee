import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { UserRole } from '../../types';
import { ShieldCheck, GraduationCap, Briefcase, UserCheck, ChevronDown, Check } from 'lucide-react';

export const RoleSwitcher: React.FC = () => {
  const { currentUser, switchRole } = useQuizbee();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const getPortalPath = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return '/admin';
      case 'trainer':
        return '/app';
      case 'manager':
        return '/manager';
      case 'learner':
        return '/learn';
      default:
        return '/learn';
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const rolesConfig: { role: UserRole; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      role: 'admin',
      label: 'Organization Admin',
      icon: <ShieldCheck className="w-4 h-4 text-[#FF319F]" />,
      desc: 'Sarah Jenkins • Full platform & security control',
    },
    {
      role: 'trainer',
      label: 'Senior Trainer / Author',
      icon: <GraduationCap className="w-4 h-4 text-emerald-600" />,
      desc: 'Marcus Vance • AI Studio, quiz editor, live hosting',
    },
    {
      role: 'manager',
      label: 'Department Manager',
      icon: <Briefcase className="w-4 h-4 text-amber-600" />,
      desc: 'Elena Rostova • Team progress & cohort reports',
    },
    {
      role: 'learner',
      label: 'Employee / Learner',
      icon: <UserCheck className="w-4 h-4 text-blue-600" />,
      desc: 'Alex Rivera • Assigned modules & live player',
    },
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white/90 border border-[#E8DDE4] shadow-xs hover:border-[#FF319F] transition-all text-xs text-[#21151E]"
        title="Switch Demo Role (Admin, Trainer, Manager, Learner)"
      >
        <span className="w-2 h-2 rounded-full bg-[#FF319F] animate-pulse"></span>
        <span className="font-semibold text-[#756873]">Role:</span>
        <span className="font-bold text-[#3D172D] capitalize">{currentUser.role}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#756873] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-[#E8DDE4] shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-2 border-b border-[#F5EFF2] mb-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">
              Switch Persona Preview
            </p>
            <p className="text-xs text-[#756873]">
              Experience Quizbee through any corporate stakeholder role.
            </p>
          </div>

          <div className="space-y-1">
            {rolesConfig.map((item) => {
              const isSelected = currentUser.role === item.role;
              return (
                <button
                  key={item.role}
                  onClick={() => {
                    switchRole(item.role);
                    setIsOpen(false);
                    navigate(getPortalPath(item.role));
                  }}
                  className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors ${
                    isSelected ? 'bg-[#FFF8F4] border border-[#FF319F]/30' : 'hover:bg-[#F5EFF2]'
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-white border border-[#E8DDE4] shrink-0 mt-0.5">
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#3D172D]">{item.label}</p>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#FF319F]" />}
                    </div>
                    <p className="text-[11px] text-[#756873] truncate">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

