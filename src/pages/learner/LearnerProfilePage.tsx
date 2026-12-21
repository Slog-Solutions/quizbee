import React, { useState } from 'react';
import { Sliders, Volume2, Eye, Sparkles, Clock } from 'lucide-react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { useAccommodations } from '../../accommodations/AccommodationProvider';
import { apiRequest } from '../../utils/api';

const AVATAR_OPTIONS = ['🐝', '🦉', '🦊', '🚀', '🎓', '📚', '⚡', '🌟'];

export const LearnerProfilePage: React.FC = () => {
  const { currentUser, updateCurrentUser, addToast } = useQuizbee();
  const { accommodations, updateAccommodations, speakText } = useAccommodations();
  const [savingAvatar, setSavingAvatar] = useState(false);

  const handleAvatarChange = async (emoji: string) => {
    setSavingAvatar(true);
    try {
      const { ok } = await apiRequest('/api/learn/profile', {
        method: 'PATCH',
        body: JSON.stringify({ avatar: emoji }),
      });
      if (ok) {
        updateCurrentUser({ avatar: emoji });
        addToast({
          title: 'Study Avatar Updated',
          message: `Selected ${emoji} for live sessions and leaderboards.`,
          type: 'success',
        });
      }
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleToggle = async (patch: Parameters<typeof updateAccommodations>[0]) => {
    await updateAccommodations(patch);
    addToast({
      title: 'Preference Saved',
      message: 'Updated your learning accessibility settings.',
      type: 'success',
    });
  };

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 sm:p-8 shadow-xs space-y-6">
        {/* Identity & Study Avatar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#F5EFF2]">
          <div>
            <h1 className="text-xl font-black text-[#3D172D]">Accessibility &amp; Study Profile</h1>
            <p className="text-xs text-[#756873] mt-1">
              {currentUser?.name} • {currentUser?.email || currentUser?.username} •{' '}
              {currentUser?.organizationName || 'Campus'}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#3D172D]">
            Leaderboard Study Avatar
          </p>
          <div className="flex flex-wrap gap-2">
            {AVATAR_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={savingAvatar}
                onClick={() => handleAvatarChange(emoji)}
                className={`w-11 h-11 rounded-2xl border-2 text-xl flex items-center justify-center cursor-pointer transition-all ${
                  currentUser?.avatar === emoji
                    ? 'border-[#FF319F] bg-pink-50 scale-105'
                    : 'border-[#E8DDE4] bg-[#FFF8F4] hover:border-[#3D172D]/30'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Accommodations */}
        <div className="space-y-4 pt-4 border-t border-[#F5EFF2] text-xs">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#FF319F]" />
            <h2 className="text-sm font-black text-[#3D172D] uppercase tracking-wider">
              Reading, Timing &amp; Sensory Accommodations
            </h2>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2">
            <p className="font-bold text-[#3D172D]">Text Size Scale</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { scale: 1, label: 'Standard (100%)' },
                { scale: 1.15, label: 'Large (115%)' },
                { scale: 1.3, label: 'Extra Large (130%)' },
              ].map((opt) => (
                <button
                  key={opt.scale}
                  type="button"
                  onClick={() => handleToggle({ fontScale: opt.scale })}
                  className={`py-2 rounded-xl font-bold cursor-pointer ${
                    Math.abs((accommodations.fontScale || 1) - opt.scale) < 0.05
                      ? 'bg-[#3D172D] text-white'
                      : 'bg-white text-[#756873] border border-[#E8DDE4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2">
            <p className="font-bold text-[#3D172D] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#FF319F]" />
              <span>Extended Quiz Timer</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { mult: 1, label: 'Standard (1.0x)' },
                { mult: 1.5, label: '1.5x Time' },
                { mult: 2, label: '2.0x Time' },
              ].map((opt) => (
                <button
                  key={opt.mult}
                  type="button"
                  onClick={() => handleToggle({ extraTimeMultiplier: opt.mult })}
                  className={`py-2 rounded-xl font-bold cursor-pointer ${
                    Math.abs((accommodations.extraTimeMultiplier || 1) - opt.mult) < 0.05
                      ? 'bg-[#3D172D] text-white'
                      : 'bg-white text-[#756873] border border-[#E8DDE4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E8DDE4] hover:bg-[#FFF8F4] cursor-pointer">
            <div className="space-y-0.5">
              <p className="font-bold text-[#3D172D] flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-emerald-600" />
                <span>Read Aloud Questions (Text-to-Speech)</span>
              </p>
              <p className="text-[11px] text-[#756873]">Vocalizes quiz prompts using browser speech synthesis.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  speakText('Read aloud test active. You are ready for your quiz.');
                }}
                className="px-2.5 py-1 rounded-lg bg-[#F5EFF2] text-[10px] font-bold text-[#3D172D]"
              >
                Test Voice
              </button>
              <input
                type="checkbox"
                checked={accommodations.readAloud}
                onChange={(e) => handleToggle({ readAloud: e.target.checked })}
                className="w-4 h-4 accent-[#FF319F]"
              />
            </div>
          </label>

          <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E8DDE4] hover:bg-[#FFF8F4] cursor-pointer">
            <div className="space-y-0.5">
              <p className="font-bold text-[#3D172D] flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-indigo-600" />
                <span>Dyslexia-Friendly Typography</span>
              </p>
              <p className="text-[11px] text-[#756873]">Increases letter spacing and uses high-legibility fonts.</p>
            </div>
            <input
              type="checkbox"
              checked={accommodations.dyslexiaFont}
              onChange={(e) => handleToggle({ dyslexiaFont: e.target.checked })}
              className="w-4 h-4 accent-[#FF319F]"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E8DDE4] hover:bg-[#FFF8F4] cursor-pointer">
            <div className="space-y-0.5">
              <p className="font-bold text-[#3D172D] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>High Contrast &amp; Focus Mode</span>
              </p>
              <p className="text-[11px] text-[#756873]">Maximizes visual contrast and reduces distractions during quizzes.</p>
            </div>
            <input
              type="checkbox"
              checked={accommodations.highContrast || accommodations.focusMode}
              onChange={(e) => handleToggle({ highContrast: e.target.checked, focusMode: e.target.checked })}
              className="w-4 h-4 accent-[#FF319F]"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
