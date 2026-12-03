import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Volume2, Eye, Type, Focus } from 'lucide-react';
import type { AccommodationProfile } from '../types';
import { apiRequest } from '../utils/api';
import { useOptionalAuth } from '../context/AuthContext';

const STORAGE_KEY = 'quizbee_v2_accommodations';

const DEFAULT_ACCOMMODATIONS: AccommodationProfile = {
  userId: '',
  dyslexiaFont: false,
  fontScale: 1,
  highContrast: false,
  focusMode: false,
  readAloud: false,
  extraTimeMultiplier: 1,
  reducedOptions: false,
};

interface AccommodationContextValue {
  accommodations: AccommodationProfile;
  updateAccommodations: (updates: Partial<AccommodationProfile>) => Promise<void>;
  speakText: (text: string) => void;
  stopSpeaking: () => void;
}

const AccommodationContext = createContext<AccommodationContextValue>({
  accommodations: DEFAULT_ACCOMMODATIONS,
  updateAccommodations: async () => {},
  speakText: () => {},
  stopSpeaking: () => {},
});

export const AccommodationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useOptionalAuth();
  const currentUser = auth?.currentUser;
  const isAuthenticated = Boolean(auth?.isAuthenticated);
  const [accommodations, setAccommodations] = useState<AccommodationProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_ACCOMMODATIONS, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_ACCOMMODATIONS;
  });

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated || currentUser?.role !== 'student') return;
    apiRequest<{ accommodations?: AccommodationProfile }>('/api/student/dashboard').then((res) => {
      if (!cancelled && res.ok && res.data?.accommodations) {
        setAccommodations((prev) => ({ ...prev, ...res.data!.accommodations }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, currentUser?.id, currentUser?.role]);

  const updateAccommodations = async (updates: Partial<AccommodationProfile>) => {
    const next: AccommodationProfile = { ...accommodations, ...updates };
    setAccommodations(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
    if (isAuthenticated) {
      await apiRequest('/api/student/accommodations', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text: string) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const UtteranceCtor = window.SpeechSynthesisUtterance;
      if (!UtteranceCtor) return;
      const utter = new UtteranceCtor(text);
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  const wrapperClass = [
    accommodations.dyslexiaFont ? 'tracking-wide leading-relaxed font-sans' : '',
    accommodations.highContrast ? 'contrast-125' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const wrapperStyle: React.CSSProperties = {
    fontSize:
      accommodations.fontScale && accommodations.fontScale !== 1
        ? `${Math.round(accommodations.fontScale * 100)}%`
        : undefined,
    fontFamily: accommodations.dyslexiaFont
      ? '"Atkinson Hyperlegible", "Verdana", "Tahoma", sans-serif'
      : undefined,
  };

  const value = useMemo(
    () => ({ accommodations, updateAccommodations, speakText, stopSpeaking }),
    [accommodations]
  );

  return (
    <AccommodationContext.Provider value={value}>
      <div
        data-dyslexia-font={accommodations.dyslexiaFont ? 'true' : 'false'}
        data-high-contrast={accommodations.highContrast ? 'true' : 'false'}
        data-focus-mode={accommodations.focusMode ? 'true' : 'false'}
        className={wrapperClass}
        style={wrapperStyle}
      >
        {children}
      </div>
    </AccommodationContext.Provider>
  );
};

export const useAccommodations = () => useContext(AccommodationContext);

export const AccommodationControls: React.FC<{
  promptText?: string;
  compact?: boolean;
}> = ({ promptText, compact = false }) => {
  const { accommodations, updateAccommodations, speakText } = useAccommodations();

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        compact ? 'text-[11px]' : 'text-xs p-2.5 rounded-2xl bg-white/10 border border-white/15'
      }`}
    >
      <button
        type="button"
        onClick={() => updateAccommodations({ dyslexiaFont: !accommodations.dyslexiaFont })}
        aria-pressed={accommodations.dyslexiaFont}
        className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer flex items-center gap-1 ${
          accommodations.dyslexiaFont
            ? 'bg-[#FF319F] text-[#3D172D] border-[#FF319F]'
            : 'bg-white/10 text-current border-current/20'
        }`}
      >
        <Type className="w-3 h-3" />
        <span>Dyslexia Font</span>
      </button>

      <button
        type="button"
        onClick={() => updateAccommodations({ highContrast: !accommodations.highContrast })}
        aria-pressed={accommodations.highContrast}
        className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer flex items-center gap-1 ${
          accommodations.highContrast
            ? 'bg-[#FF319F] text-[#3D172D] border-[#FF319F]'
            : 'bg-white/10 text-current border-current/20'
        }`}
      >
        <Eye className="w-3 h-3" />
        <span>High Contrast</span>
      </button>

      <button
        type="button"
        onClick={() => updateAccommodations({ focusMode: !accommodations.focusMode })}
        aria-pressed={accommodations.focusMode}
        className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer flex items-center gap-1 ${
          accommodations.focusMode
            ? 'bg-[#FF319F] text-[#3D172D] border-[#FF319F]'
            : 'bg-white/10 text-current border-current/20'
        }`}
      >
        <Focus className="w-3 h-3" />
        <span>Focus Mode</span>
      </button>

      <button
        type="button"
        onClick={() =>
          updateAccommodations({
            fontScale: accommodations.fontScale >= 1.25 ? 1 : Number((accommodations.fontScale + 0.15).toFixed(2)),
          })
        }
        className="px-2.5 py-1 rounded-lg border border-current/20 bg-white/10 font-bold cursor-pointer"
      >
        A {Math.round((accommodations.fontScale || 1) * 100)}%
      </button>

      <button
        type="button"
        onClick={() => {
          const next = !accommodations.readAloud;
          void updateAccommodations({ readAloud: next });
          if (next && promptText) speakText(promptText);
        }}
        aria-pressed={accommodations.readAloud}
        className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer flex items-center gap-1 ${
          accommodations.readAloud
            ? 'bg-[#FFC48A] text-[#3D172D] border-[#FFC48A]'
            : 'bg-white/10 text-current border-current/20'
        }`}
      >
        <Volume2 className="w-3 h-3" />
        <span>Read Aloud</span>
      </button>
    </div>
  );
};
