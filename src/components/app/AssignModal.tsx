import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Resource, SessionMode } from '../../types';
import {
  X,
  Radio,
  Clock,
  Users2,
  Trophy,
  Copy,
  Check,
  ArrowRight,
  ShieldAlert,
  Calendar,
} from 'lucide-react';

interface AssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  resource: Resource;
}

export const AssignModal: React.FC<AssignModalProps> = ({ isOpen, onClose, resource }) => {
  const { createSession, groups, addToast } = useQuizbee();
  const navigate = useNavigate();

  const [mode, setMode] = useState<SessionMode>('live_instructor');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [passingScore, setPassingScore] = useState<number>(resource.passingScorePercent || 80);
  const [deadline, setDeadline] = useState('2026-11-30');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleLaunch = async () => {
    const session = await createSession(resource.id, mode, {
      shuffleQuestions,
      shuffleOptions,
      passPercentRequired: passingScore,
      deadline: mode === 'async_assignment' ? deadline : undefined,
    });

    onClose();

    if (mode === 'live_instructor' || mode === 'live_participant' || mode === 'team_challenge') {
      // Direct navigation to Host Room
      navigate(`/host/${session.joinCode}`);
    } else {
      // Async assignment created
      addToast({
        type: 'success',
        title: 'Activity Assigned!',
        message: `Direct link: ${window.location.origin}/join/${session.joinCode}`,
      });
      navigate('/trainer/sessions');
    }
  };

  const modesConfig = [
    {
      id: 'live_instructor' as SessionMode,
      title: 'Instructor-Led Live Session',
      desc: 'Trainer controls question progression. Perfect for town halls, webinars, and classroom sprints.',
      icon: <Radio className="w-5 h-5 text-rose-600" />,
      badge: 'Synchronous',
    },
    {
      id: 'live_participant' as SessionMode,
      title: 'Participant-Paced Live Arena',
      desc: 'Everyone plays simultaneously in real time, but learners move at their own reading pace.',
      icon: <Clock className="w-5 h-5 text-indigo-600" />,
      badge: 'Self-Paced Live',
    },
    {
      id: 'async_assignment' as SessionMode,
      title: 'Asynchronous Compliance Track',
      desc: 'Set a completion deadline and passing score target. Learners complete independently.',
      icon: <ShieldAlert className="w-5 h-5 text-emerald-600" />,
      badge: 'Deadline & Audit',
    },
    {
      id: 'team_challenge' as SessionMode,
      title: 'Team vs Team Tournament',
      desc: 'Employees split into departmental teams. Points aggregate into a department leaderboard.',
      icon: <Trophy className="w-5 h-5 text-amber-500" />,
      badge: 'Collaborative',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-[#E8DDE4] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#F5EFF2] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FF319F]/20 text-[#3D172D]">
                Delivery Setup
              </span>
              <h2 className="text-lg font-extrabold text-[#3D172D] truncate max-w-md">
                Assign: {resource.title}
              </h2>
            </div>
            <p className="text-xs text-[#756873] mt-0.5">
              Select delivery mode, audience, and scoring parameters.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Step 1: Delivery Mode */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-2.5">
              1. Choose Delivery Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {modesConfig.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setMode(item.id)}
                  className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    mode === item.id
                      ? 'border-[#FF319F] bg-[#FFF8F4] ring-2 ring-[#FF319F]/20'
                      : 'border-[#E8DDE4] hover:bg-[#F5EFF2]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="p-1.5 rounded-lg bg-white border border-[#E8DDE4] shrink-0">
                      {item.icon}
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#E8DDE4] text-[#756873]">
                      {item.badge}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-[#3D172D] mb-1">{item.title}</h4>
                  <p className="text-[11px] text-[#756873] leading-snug">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Audience Target */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-2">
              2. Target Audience / Department
            </label>
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F]"
            >
              <option value="all">🏢 All Company Employees (Open Participation)</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  👥 {g.name} ({g.memberCount} members) — {g.department}
                </option>
              ))}
            </select>
          </div>

          {/* Step 3: Mode-specific options */}
          {mode === 'async_assignment' && (
            <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#3D172D]">
                <Calendar className="w-4 h-4 text-[#FF319F]" />
                <span>Compliance & Deadline Parameters</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-[#756873] mb-1">
                    Completion Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8DDE4] bg-white font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#756873] mb-1">
                    Minimum Passing Score: {passingScore}%
                  </label>
                  <input
                    type="range"
                    min="50"
                    max="100"
                    step="5"
                    value={passingScore}
                    onChange={(e) => setPassingScore(Number(e.target.value))}
                    className="w-full accent-[#FF319F]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Engagement Toggles */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D]">
              3. Session Experience Options
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-[#E8DDE4] hover:bg-[#F5EFF2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="rounded accent-[#FF319F]"
                />
                <span className="font-semibold text-[#3D172D]">Shuffle Questions</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-[#E8DDE4] hover:bg-[#F5EFF2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="rounded accent-[#FF319F]"
                />
                <span className="font-semibold text-[#3D172D]">Shuffle Answer Options</span>
              </label>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="px-6 py-4 bg-[#F5EFF2] border-t border-[#E8DDE4] flex items-center justify-between">
          <button
            onClick={onClose}
            className="text-xs font-bold text-[#756873] hover:text-[#3D172D]"
          >
            Cancel
          </button>

          <button
            onClick={handleLaunch}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/20 hover:scale-105 transition-all cursor-pointer"
          >
            <span>{mode.startsWith('live') ? 'Launch Live Host Room' : 'Confirm Assignment'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

