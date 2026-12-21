import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../../components/common/Logo';
import { soundManager } from '../../utils/audio';
import { getPlayerPidForSession, getPlayerToken } from '../../utils/api';
import {
  Sparkles,
  ArrowRight,
  Volume2,
  VolumeX,
  UserCheck,
  Check,
  HelpCircle,
} from 'lucide-react';

export const LobbyPage: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const { getSession, fetchSessionByCode, getResource, joinSession, currentUser, addToast } = useQuizbee();
  const navigate = useNavigate();

  const cleanCode = (code || '').toUpperCase().trim();
  const [isLoadingSession, setIsLoadingSession] = useState(false);

  useEffect(() => {
    if (cleanCode && !getSession(cleanCode)) {
      setIsLoadingSession(true);
      fetchSessionByCode(cleanCode).finally(() => setIsLoadingSession(false));
    }
  }, [cleanCode]);

  const session = getSession(cleanCode);
  const resource =
    (session as any)?.resource ||
    (session ? getResource(session.resourceId) : undefined);

  const [name, setName] = useState(currentUser?.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState('🐝');
  const [muted, setMuted] = useState(soundManager.getMuted());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const avatars = ['🐝', '🦁', '🚀', '⚡', '🦊', '🎯', '💎', '🦄', '🐼', '🧠'];

  if (isLoadingSession && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6 text-center">
        <p className="text-sm font-bold text-[#3D172D] animate-pulse">Loading live session {cleanCode}...</p>
      </div>
    );
  }

  if (!session || !resource) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6 text-center">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDE4] shadow-xl max-w-md">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto mb-3" />
          <h2 className="text-xl font-bold text-[#3D172D] mb-2">Session PIN Expired or Invalid</h2>
          <p className="text-xs text-[#756873] mb-6">
            We couldn't locate an active session with code <strong>{cleanCode}</strong>.
          </p>
          <Link
            to="/join"
            className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]"
          >
            Try Another Code
          </Link>
        </div>
      </div>
    );
  }

  if (session.status === 'completed') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6 text-center">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDE4] shadow-xl max-w-md space-y-4">
          <Check className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-bold text-[#3D172D]">Session Already Ended</h2>
          <p className="text-xs text-[#756873]">
            Live session <strong>{cleanCode}</strong> ({resource.title}) has concluded and is no longer accepting new participants.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/join"
              className="px-5 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]"
            >
              Join Another PIN
            </Link>
            <Link
              to="/learn"
              className="px-5 py-2.5 rounded-full text-xs font-bold bg-[#F5EFF2] text-[#3D172D]"
            >
              Student Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const existingPid = getPlayerPidForSession(cleanCode);
  const existingParticipant =
    existingPid && getPlayerToken() ? session.participants?.[existingPid] : undefined;

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      const result = await joinSession(cleanCode, name.trim(), selectedAvatar);

      if (result) {
        soundManager.playCorrect();
        navigate(`/play/${session.joinCode}?pid=${result.participantId}`);
      } else {
        addToast({ type: 'error', title: 'Could Not Join', message: 'Check the PIN and try again.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F4] justify-between">
      {/* Header */}
      <header className="p-6 flex items-center justify-between max-w-4xl mx-auto w-full">
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const m = soundManager.toggleMute();
              setMuted(m);
            }}
            className="p-2 rounded-xl bg-white border border-[#E8DDE4] text-[#3D172D] hover:bg-[#F5EFF2]"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
          </button>
        </div>
      </header>

      {/* Center Setup */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-xl p-8 space-y-6 animate-in zoom-in-95">
          {/* Activity Brief */}
          <div className="text-center space-y-2 border-b border-[#F5EFF2] pb-6">
            <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-[#FF319F]/15 text-[#FF319F]">
              Session PIN: {session.joinCode}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#3D172D]">
              {resource.title}
            </h1>
            <p className="text-xs text-[#756873]">
              Hosted by <strong className="text-[#3D172D]">{session.hostName}</strong> • {(resource.questions || []).length} items
            </p>
          </div>

          {/* Rejoin Existing Seat Prompt if tab already joined */}
          {existingParticipant && existingPid && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="text-left min-w-0">
                <p className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>Already joined as {existingParticipant.name}</span>
                </p>
                <p className="text-[11px] text-emerald-700">
                  Resume your active seat instead of creating a duplicate entry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/play/${session.joinCode}?pid=${existingPid}`)}
                className="px-4 py-2 rounded-full text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 cursor-pointer"
              >
                Rejoin Seat
              </button>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleJoin} className="space-y-6">
            {/* Avatar Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-3 text-center">
                Choose Your Activity Avatar
              </label>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {avatars.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setSelectedAvatar(av)}
                    className={`w-12 h-12 rounded-2xl text-2xl flex items-center justify-center transition-all cursor-pointer ${
                      selectedAvatar === av
                        ? 'bg-[#FF319F]/20 border-2 border-[#FF319F] scale-110 shadow-sm'
                        : 'bg-[#F5EFF2] border border-[#E8DDE4] hover:scale-105'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>

            {/* Display Name Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-1.5">
                Your Display Name / Nickname
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                required
                maxLength={25}
                className="w-full px-4 py-3 rounded-2xl bg-[#F5EFF2] border border-[#E8DDE4] text-sm font-bold text-[#21151E] focus:outline-none focus:border-[#FF319F] focus:bg-white transition-all text-center"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="w-full py-4 rounded-full text-sm font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-[1.02] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>Join Activity Arena</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-[#756873]">
        <p>Quizbee Campus • Safe &amp; Secure Participation</p>
      </footer>
    </div>
  );
};

