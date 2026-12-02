import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../../components/common/Logo';
import { ArrowLeft, Sliders, Volume2, Eye, Type, Save } from 'lucide-react';

export const LearnerProfilePage: React.FC = () => {
  const { currentUser, addToast } = useQuizbee();

  const [textSize, setTextSize] = useState<'normal' | 'large' | 'extra_large'>(() => {
    try {
      return JSON.parse(localStorage.getItem('quizbee_v1_accessibility') || '{}').textSize || 'normal';
    } catch {
      return 'normal';
    }
  });
  const [highContrast, setHighContrast] = useState(() => {
    try {
      return Boolean(JSON.parse(localStorage.getItem('quizbee_v1_accessibility') || '{}').highContrast);
    } catch {
      return false;
    }
  });
  const [dyslexiaFont, setDyslexiaFont] = useState(() => {
    try {
      return Boolean(JSON.parse(localStorage.getItem('quizbee_v1_accessibility') || '{}').dyslexiaFont);
    } catch {
      return false;
    }
  });
  const [readAloud, setReadAloud] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('quizbee_v1_accessibility') || '{}');
      return saved.readAloud !== undefined ? Boolean(saved.readAloud) : true;
    } catch {
      return true;
    }
  });

  const handleSave = () => {
    localStorage.setItem(
      'quizbee_v1_accessibility',
      JSON.stringify({ textSize, highContrast, dyslexiaFont, readAloud })
    );
    addToast({
      type: 'success',
      title: 'Accessibility Preferences Saved',
      message: 'Settings persisted and applied to your future activity sessions.',
    });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between">
      <header className="h-16 bg-white border-b border-[#E8DDE4] px-4 sm:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link to="/learn" className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Logo size="sm" />
        </div>
        <Link to="/learn" className="text-xs font-bold text-[#FF319F] hover:underline">
          Back to Portal
        </Link>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-8 space-y-6">
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF319F]">
              Learner Accommodations & Preferences
            </span>
            <h1 className="text-2xl font-black text-[#3D172D] mt-1">
              Accessibility & Learning Settings
            </h1>
            <p className="text-xs text-[#756873]">
              Personalize font size, auditory cues, and visual contrast for your optimal learning experience.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            {/* Text Size */}
            <div className="p-4 rounded-2xl bg-[#F5EFF2] space-y-2">
              <label className="font-bold text-[#3D172D] flex items-center gap-2">
                <Type className="w-4 h-4 text-[#FF319F]" />
                <span>Text Sizing</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'normal', label: 'Standard (16px)' },
                  { id: 'large', label: 'Large (18px)' },
                  { id: 'extra_large', label: 'Extra Large (22px)' },
                ].map((size) => (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => setTextSize(size.id as typeof textSize)}
                    className={`py-2 rounded-xl font-bold transition-all ${
                      textSize === size.id
                        ? 'bg-[#3D172D] text-white'
                        : 'bg-white text-[#756873] border border-[#E8DDE4]'
                    }`}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Read Aloud Voice Support */}
            <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E8DDE4] hover:bg-[#F5EFF2] cursor-pointer">
              <div className="space-y-0.5">
                <p className="font-bold text-[#3D172D] flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-emerald-600" />
                  <span>Read Aloud Questions (Speech Synthesis)</span>
                </p>
                <p className="text-[11px] text-[#756873]">
                  Automatically vocalize question prompts and choice descriptions
                </p>
              </div>
              <input
                type="checkbox"
                checked={readAloud}
                onChange={(e) => setReadAloud(e.target.checked)}
                className="w-4 h-4 accent-[#FF319F]"
              />
            </label>

            {/* Dyslexia Friendly Font */}
            <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E8DDE4] hover:bg-[#F5EFF2] cursor-pointer">
              <div className="space-y-0.5">
                <p className="font-bold text-[#3D172D] flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <span>Dyslexia-Friendly High-Legibility Font Mode</span>
                </p>
                <p className="text-[11px] text-[#756873]">
                  Increases character spacing and heavily weighted baselines
                </p>
              </div>
              <input
                type="checkbox"
                checked={dyslexiaFont}
                onChange={(e) => setDyslexiaFont(e.target.checked)}
                className="w-4 h-4 accent-[#FF319F]"
              />
            </label>

            {/* High Contrast */}
            <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E8DDE4] hover:bg-[#F5EFF2] cursor-pointer">
              <div className="space-y-0.5">
                <p className="font-bold text-[#3D172D]">
                  High Contrast Colors (WCAG AAA)
                </p>
                <p className="text-[11px] text-[#756873]">
                  Maximizes color contrast ratios on answer buttons
                </p>
              </div>
              <input
                type="checkbox"
                checked={highContrast}
                onChange={(e) => setHighContrast(e.target.checked)}
                className="w-4 h-4 accent-[#FF319F]"
              />
            </label>
          </div>

          <div className="flex justify-end pt-4 border-t border-[#F5EFF2]">
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
            >
              <Save className="w-4 h-4" />
              <span>Save Preferences</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Inclusive Workplace Learning</p>
      </footer>
    </div>
  );
};

