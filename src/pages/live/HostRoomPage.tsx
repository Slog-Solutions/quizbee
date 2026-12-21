import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { soundManager } from '../../utils/audio';
import { getSocket } from '../../utils/socket';
import { QrCodeSvg, downloadQrPng } from '../../components/common/QrCodeSvg';
import { computeRemainingSeconds } from '../../../shared/sessionTimer';
import {
  Users,
  Play,
  Pause,
  PauseCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Trophy,
  StopCircle,
  Clock,
  Sparkles,
  QrCode,
  Download,
  Volume2,
  VolumeX,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Flame,
  Loader2,
} from 'lucide-react';

const formatMarkedChoice = (
  ans: { selectedOptionIds?: string[]; textAnswer?: string },
  question?: { options?: Array<{ id: string; text: string }> }
) => {
  const opts = question?.options || [];
  if (ans.selectedOptionIds?.length && opts.length > 0) {
    const labels = ans.selectedOptionIds
      .map((id) => {
        const idx = opts.findIndex((o) => o.id === id);
        return idx >= 0 ? `Opt ${String.fromCharCode(65 + idx)}` : '';
      })
      .filter(Boolean);
    if (labels.length > 0) return labels.join(', ');
  }
  if (ans.textAnswer?.trim()) {
    const trimmed = ans.textAnswer.trim();
    return `"${trimmed.length > 16 ? `${trimmed.slice(0, 16)}...` : trimmed}"`;
  }
  return 'Submitted';
};

/** Computes icon, badge, and row styling for each student in the live host roster. */
const getStudentRowMeta = (
  ans: { selectedOptionIds?: string[]; textAnswer?: string; isCorrect?: boolean; pointsEarned?: number; needsManualGrading?: boolean } | undefined,
  question: { options?: Array<{ id: string; text: string }> },
  isActivelyMarking: boolean,
  showGradeDetails: boolean
) => {
  if (!ans) {
    return {
      rowClass: isActivelyMarking ? 'bg-[#FF319F]/10 border-[#FF319F]/40' : 'bg-white/5 border-white/10',
      iconWrapClass: 'bg-amber-500/15 border-amber-400/40',
      iconTitle: isActivelyMarking ? 'Student is marking answer...' : 'Waiting for answer',
      iconKind: 'buffering' as const,
      subtitle: isActivelyMarking ? 'Marking answer...' : 'Not answered yet',
      pillClass: isActivelyMarking
        ? 'bg-[#FF319F]/20 text-[#FFC48A] border border-[#FF319F]/40 animate-pulse'
        : 'bg-white/10 text-white/60',
      pillLabel: isActivelyMarking ? 'Marking' : 'Buffering',
      showCheckPillIcon: false,
    };
  }

  const chosenSummary = formatMarkedChoice(ans, question);
  if (showGradeDetails && ans.needsManualGrading) {
    return {
      rowClass: 'bg-emerald-500/10 border-emerald-400/30',
      iconWrapClass: 'bg-amber-500/20 border-amber-400/50',
      iconTitle: 'Submitted for review',
      iconKind: 'review' as const,
      subtitle: `${chosenSummary} · Review`,
      pillClass: 'bg-amber-500/20 text-amber-300 border border-amber-400/40',
      pillLabel: 'Review',
      showCheckPillIcon: false,
    };
  }
  if (showGradeDetails && !ans.isCorrect) {
    return {
      rowClass: 'bg-rose-500/10 border-rose-400/30',
      iconWrapClass: 'bg-rose-500/20 border-rose-400/50',
      iconTitle: 'Marked incorrect',
      iconKind: 'wrong' as const,
      subtitle: `${chosenSummary} · Wrong`,
      pillClass: 'bg-rose-500/20 text-rose-300 border border-rose-400/40',
      pillLabel: 'Incorrect',
      showCheckPillIcon: false,
    };
  }

  return {
    rowClass: 'bg-emerald-500/10 border-emerald-400/30',
    iconWrapClass: 'bg-emerald-500/20 border-emerald-400/50',
    iconTitle: ans.isCorrect ? 'Marked correct' : 'Answer marked',
    iconKind: 'marked' as const,
    subtitle: showGradeDetails ? `${chosenSummary} · +${ans.pointsEarned || 0} pts` : 'Answer marked',
    pillClass: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40',
    pillLabel: showGradeDetails ? 'Correct' : 'Marked',
    showCheckPillIcon: true,
  };
};

export const HostRoomPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { getSession, fetchSessionByCode, getResource, startSession, advanceSessionQuestion, togglePauseSession, toggleRevealAnswers, toggleLeaderboard, endSession, sessions, addToast } = useQuizbee();
  const navigate = useNavigate();

  const cleanCode = (sessionId || '').toUpperCase().trim();
  const session = cleanCode ? getSession(cleanCode) : undefined;
  const resource = session ? getResource(session.resourceId) : undefined;

  const [copiedLink, setCopiedLink] = useState(false);
  const [muted, setMuted] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [pauseResumeIn, setPauseResumeIn] = useState<number | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [activeMarking, setActiveMarking] = useState<Record<string, string>>({});
  const [showLiveGrades, setShowLiveGrades] = useState(false);

  // Fetch & join Socket.io host room on mount and reconnect
  useEffect(() => {
    if (!cleanCode) return;
    if (!getSession(cleanCode)) {
      setIsLoadingSession(true);
      void fetchSessionByCode(cleanCode).finally(() => setIsLoadingSession(false));
    }

    const socket = getSocket();
    const joinAsHost = () => {
      try {
        socket.emit('join-session', { sessionCode: cleanCode, role: 'host' });
      } catch {}
    };
    const handlePlayerActivity = (payload: {
      sessionCode?: string;
      participantId?: string;
      questionId?: string;
      active?: boolean;
    }) => {
      if (
        !payload?.participantId ||
        !payload?.questionId ||
        (payload.sessionCode && payload.sessionCode.toUpperCase() !== cleanCode)
      ) {
        return;
      }
      setActiveMarking((prev) => {
        if (!payload.active) {
          const next = { ...prev };
          delete next[payload.participantId!];
          return next;
        }
        return { ...prev, [payload.participantId!]: payload.questionId! };
      });
    };

    joinAsHost();
    socket.on('connect', joinAsHost);
    socket.on('host:player-activity', handlePlayerActivity);

    return () => {
      socket.off('connect', joinAsHost);
      socket.off('host:player-activity', handlePlayerActivity);
    };
  }, [cleanCode]);

  const activeSession = session;
  const activeResource =
    resource ||
    (activeSession as any)?.resource ||
    (activeSession ? getResource(activeSession.resourceId) : undefined);

  // Clear per-question active typing indicators on question change
  useEffect(() => {
    setActiveMarking({});
  }, [activeSession?.currentQuestionIndex, activeSession?.status]);

  // Safety sync fallback only when Socket.IO is disconnected
  useEffect(() => {
    if (!cleanCode || !activeSession) return;
    if (activeSession.status !== 'waiting' && activeSession.status !== 'in_progress') return;
    const poll = setInterval(() => {
      try {
        if (!getSocket().connected) {
          void fetchSessionByCode(cleanCode);
        }
      } catch {}
    }, 4000);
    return () => clearInterval(poll);
  }, [cleanCode, activeSession?.status]);

  // Timer countdown when question in progress & not paused
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'in_progress') {
      setPauseResumeIn(null);
      return;
    }

    const currentQ = (activeResource?.questions || [])[activeSession.currentQuestionIndex];
    const initialTime = computeRemainingSeconds(activeSession, currentQ);
    setTimeLeft(initialTime);

    if (activeSession.isPaused) {
      return;
    }

    setPauseResumeIn(null);
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        if (prev <= 6 && !muted) {
          soundManager.playTick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    activeSession?.currentQuestionIndex,
    activeSession?.status,
    activeSession?.isPaused,
    activeSession?.questionStartedAt,
    activeSession?.remainingSecondsOnPause,
    muted,
  ]);

  // Optional timed pause countdown that auto-resumes when configured
  useEffect(() => {
    if (!activeSession?.isPaused || pauseResumeIn === null) return;
    if (pauseResumeIn <= 0) {
      setPauseResumeIn(null);
      void togglePauseSession(activeSession.joinCode, timeLeft);
      return;
    }
    const t = setTimeout(() => {
      setPauseResumeIn((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(t);
  }, [activeSession?.isPaused, pauseResumeIn, activeSession?.joinCode, timeLeft]);

  if (isLoadingSession && !activeSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#3D172D] text-white p-6">
        <p className="text-sm font-bold animate-pulse">Loading host session {cleanCode}...</p>
      </div>
    );
  }

  if (!activeSession || !activeResource) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#3D172D] text-white p-6">
        <div className="text-center max-w-md">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto mb-3" />
          <h2 className="text-xl font-bold mb-2">No Active Session</h2>
          <p className="text-xs text-[#FFC48A]/80 mb-6">Create a live session from your Content Library to host.</p>
          <Link to="/teacher/library" className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]">
            Go to Library
          </Link>
        </div>
      </div>
    );
  }

  const participantsList = Object.values(activeSession.participants || {});
  const questionsList = activeResource.questions || [];
  const currentQuestion = questionsList[activeSession.currentQuestionIndex];
  const totalQuestions = questionsList.length;

  // Count how many participants answered current question
  const answeredCount = participantsList.filter(
    (p) => currentQuestion && p.answers?.[currentQuestion.id]
  ).length;

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/join/${activeSession.joinCode}`
      : `/join/${activeSession.joinCode}`;
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    addToast({ type: 'success', title: 'Invite Link Copied!', message: joinUrl });
  };

  const handleStartSession = () => {
    void startSession(activeSession.joinCode);
    soundManager.playFanfare();
  };

  const handleNextQuestion = () => {
    void advanceSessionQuestion(activeSession.joinCode, questionsList.length);
  };

  const handleEndSession = async () => {
    const report = await endSession(activeSession.joinCode);
    if (report) {
      navigate(`/teacher/reports/${report.id}`);
    } else {
      navigate('/teacher/reports');
    }
  };

  // Sorted leaderboard and stable alphabetical live roster
  const sortedLeaderboard = [...participantsList].sort((a, b) => (b?.score || 0) - (a?.score || 0));
  const orderedStudents = [...participantsList].sort((a, b) =>
    String(a.name || '').localeCompare(String(b.name || ''))
  );
  const waitingCount = Math.max(0, participantsList.length - answeredCount);

  return (
    <div className="min-h-screen flex flex-col bg-[#21151E] text-white selection:bg-[#FF319F]">
      {/* Top Host Bar */}
      <header className="h-16 px-6 bg-[#2B1020] border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link to="/teacher/sessions" className="flex items-center gap-2 group">
            <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <span className="text-xs font-black uppercase tracking-wider text-rose-400">
              Live Teacher Control
            </span>
          </Link>
          <div className="h-4 w-px bg-white/20 hidden sm:block" />
          <h2 className="text-xs sm:text-sm font-bold text-white truncate max-w-sm hidden sm:block">
            {activeResource.title}
          </h2>
        </div>

        {/* Join Info Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/10 border border-white/20 text-xs font-mono font-bold">
            <span className="text-[#FFC48A]">PIN:</span>
            <span className="text-lg tracking-widest text-white">{activeSession.joinCode}</span>
            <button onClick={handleCopyLink} className="p-1 hover:text-[#FF319F] transition-colors" title="Copy Direct URL">
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            onClick={() => setShowQrModal(true)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Display Large QR Code for Mobile Scanning"
          >
            <QrCode className="w-4 h-4" />
          </button>

          {/* Sound Toggle */}
          <button
            onClick={() => {
              const newMuted = soundManager.toggleMute();
              setMuted(newMuted);
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Open Learner Tab Button (Handy demo shortcut) */}
          <a
            href={`/join/${activeSession.joinCode}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#FFC48A] text-[#3D172D] hover:scale-105 transition-transform"
          >
            <span>Open Learner Player Tab</span>
            <ArrowRight className="w-3 h-3" />
          </a>

          {/* End Session Button */}
          <button
            onClick={handleEndSession}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-rose-600/30 text-rose-300 hover:bg-rose-600 hover:text-white border border-rose-500/40 transition-colors"
          >
            End Session
          </button>
        </div>
      </header>

      {/* Main Host Arena Body */}
      <main className="flex-1 flex flex-col p-6 sm:p-8 max-w-6xl w-full mx-auto justify-between">
        {/* STATE 1: WAITING LOBBY */}
        {activeSession.status === 'waiting' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in">
            <div className="w-full max-w-3xl flex flex-col md:flex-row items-center justify-between gap-6 bg-white/5 rounded-3xl border border-white/15 p-6 sm:p-8">
              <div className="space-y-3 text-center md:text-left">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#FFC48A] border border-[#FF319F]/40">
                  Join at {typeof window !== 'undefined' ? window.location.host : 'quizbee'}/join
                </span>
                <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
                  Game PIN: <span className="text-[#FF319F]">{activeSession.joinCode}</span>
                </h1>
                <p className="text-sm text-[#FFC48A]/80 max-w-md">
                  Students can scan the QR code with their phone camera or enter the PIN at <strong className="text-white">/join</strong>.
                </p>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Link Copied' : 'Copy Join Link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#FFC48A]/15 hover:bg-[#FFC48A]/25 text-[#FFC48A] border border-[#FFC48A]/30 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Full-Screen QR</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="group bg-white p-3 rounded-2xl shadow-xl border-2 border-white/80 hover:scale-105 transition-transform shrink-0 cursor-pointer"
                title="Click to enlarge QR code"
              >
                <QrCodeSvg
                  value={joinUrl}
                  label={`Scan QR code to join session ${activeSession.joinCode}`}
                  className="w-36 h-36"
                />
                <span className="block mt-1.5 text-[10px] font-black uppercase tracking-wider text-[#3D172D] group-hover:text-[#FF319F]">
                  Scan to Join
                </span>
              </button>
            </div>

            {/* Roster Grid of Joined Learners */}
            <div className="w-full max-w-3xl bg-white/5 rounded-3xl border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between text-xs text-[#FFC48A]">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#FF319F]" />
                  <span className="font-bold uppercase tracking-wider">
                    Joined Participants ({participantsList.length})
                  </span>
                </div>
                <span>Waiting for host to start...</span>
              </div>

              {participantsList.length === 0 ? (
                <div className="py-8 text-xs text-white/50">
                  Waiting for players to join with PIN <strong className="text-white">{activeSession.joinCode}</strong>...
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {participantsList.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/10 border border-white/15 animate-in zoom-in-95"
                    >
                      <span className="text-xl">{p.avatar}</span>
                      <span className="text-xs font-bold text-white truncate">{p.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Start Button */}
            <button
              onClick={handleStartSession}
              className="inline-flex items-center gap-3 px-10 py-4 rounded-full text-base font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xl shadow-[#FF319F]/40 hover:scale-105 transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start Activity Now</span>
            </button>
          </div>
        )}

        {/* STATE 2: ACTIVE QUESTION IN PROGRESS */}
        {activeSession.status === 'in_progress' && currentQuestion && (
          <div className="flex-1 flex flex-col justify-between space-y-6 animate-in fade-in">
            {/* Question Header & Timer Bar */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 font-bold uppercase tracking-wider text-[#FFC48A]">
                  Question {activeSession.currentQuestionIndex + 1} of {totalQuestions}
                </span>

                <div className="flex items-center gap-3">
                  {/* Timer Ring + Quick Pause Toggle */}
                  <div
                    className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono font-bold ${
                      activeSession.isPaused
                        ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                        : 'bg-white/10 border-white/20 text-white'
                    }`}
                  >
                    <Clock className={`w-3.5 h-3.5 ${activeSession.isPaused ? 'text-amber-300' : 'text-[#FF319F]'}`} />
                    <span
                      className={
                        activeSession.isPaused
                          ? 'text-amber-200 font-extrabold'
                          : timeLeft <= 5
                          ? 'text-rose-400 text-sm font-extrabold animate-pulse'
                          : 'text-white'
                      }
                    >
                      {activeSession.isPaused
                        ? `PAUSED · ${timeLeft}s`
                        : timeLeft === 0 && activeSession.status === 'in_progress'
                        ? 'Time Up · 0s'
                        : `${timeLeft}s`}
                    </span>
                    <button
                      type="button"
                      onClick={() => void togglePauseSession(activeSession.joinCode, timeLeft)}
                      className="ml-1 p-1 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                      title={activeSession.isPaused ? 'Resume Quiz & Timer' : 'Pause Quiz & Timer'}
                      aria-label={activeSession.isPaused ? 'Resume Quiz' : 'Pause Quiz'}
                    >
                      {activeSession.isPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
                    </button>
                  </div>

                  {/* Responses Counter */}
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {answeredCount} / {participantsList.length} Answered
                    </span>
                  </div>
                </div>
              </div>

              {/* Big Question Prompt Box */}
              <div className="p-8 sm:p-10 rounded-3xl bg-white/10 border border-white/15 shadow-2xl text-center">
                <h2 className="text-xl sm:text-3xl font-extrabold text-white leading-snug">
                  {currentQuestion.prompt}
                </h2>
              </div>

              {activeSession.isPaused && (
                <div className="p-4 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex flex-wrap items-center justify-between gap-3 text-xs animate-in fade-in">
                  <div className="flex items-center gap-2.5 text-amber-100">
                    <PauseCircle className="w-5 h-5 text-amber-300 shrink-0" />
                    <div>
                      <p className="font-extrabold text-white">
                        Quiz Paused for Students &amp; Teacher Timer ({timeLeft}s remaining)
                      </p>
                      <p className="text-[11px] text-amber-200/85">
                        {pauseResumeIn !== null
                          ? `Auto-resuming in ${pauseResumeIn}s...`
                          : 'Students cannot submit answers until you resume or advance.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[30, 60, 120].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setPauseResumeIn(sec)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                          pauseResumeIn !== null && pauseResumeIn <= sec && pauseResumeIn > sec - 30
                            ? 'bg-amber-300 text-[#3D172D] border-amber-200'
                            : 'bg-white/10 text-amber-100 border-white/20 hover:bg-white/20'
                        }`}
                      >
                        {sec >= 60 ? `${sec / 60}m Break` : `${sec}s Break`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setPauseResumeIn(null);
                        void togglePauseSession(activeSession.joinCode, timeLeft);
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-emerald-400 text-[#3D172D] hover:bg-emerald-300 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Resume Now</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Question Content + Live Student Progress Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start flex-1">
              <div className="lg:col-span-2 space-y-4">
                {/* IF SHOWING LEADERBOARD */}
                {activeSession.showLeaderboard ? (
                  <div className="bg-white/10 rounded-3xl border border-white/15 p-6 sm:p-8 space-y-4 w-full animate-in zoom-in-95">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-400" />
                        <h3 className="text-base font-extrabold text-white">Live Leaderboard</h3>
                      </div>
                      <span className="text-xs text-[#FFC48A]">Top Performers</span>
                    </div>

                    <div className="space-y-2">
                      {sortedLeaderboard.slice(0, 5).map((p, idx) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10"
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                              idx === 0 ? 'bg-amber-400 text-black' : idx === 1 ? 'bg-slate-300 text-black' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-white/10 text-white'
                            }`}>
                              {idx + 1}
                            </span>
                            <span className="text-xl">{p.avatar}</span>
                            <span className="text-sm font-bold text-white">{p.name}</span>
                            {p.streak > 1 && (
                              <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-400 bg-amber-400/20 px-2 py-0.5 rounded-full">
                                <Flame className="w-3 h-3 fill-current" />
                                {p.streak}x
                              </span>
                            )}
                          </div>
                          <span className="text-sm font-extrabold text-[#FF319F] font-mono">
                            {p.score} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* ANSWER CHOICES GRID OR OPEN QUESTION PROMPT */
                  (currentQuestion.options || []).length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(currentQuestion.options || []).map((opt: { id: string; text: string; isCorrect?: boolean }, oIdx: number) => {
                        const bgColors = [
                          'bg-rose-900/40 border-rose-500/40 hover:bg-rose-900/60',
                          'bg-blue-900/40 border-blue-500/40 hover:bg-blue-900/60',
                          'bg-amber-900/40 border-amber-500/40 hover:bg-amber-900/60',
                          'bg-emerald-900/40 border-emerald-500/40 hover:bg-emerald-900/60',
                        ];
                        const color = bgColors[oIdx % bgColors.length];

                        const isCorrect = opt.isCorrect;
                        const isRevealed = activeSession.showQuestionAnswers;

                        return (
                          <div
                            key={opt.id}
                            className={`p-6 rounded-3xl border transition-all flex items-center justify-between ${color} ${
                              isRevealed && isCorrect
                                ? 'ring-4 ring-emerald-400 bg-emerald-800/80 border-emerald-300'
                                : isRevealed && !isCorrect
                                ? 'opacity-40'
                                : ''
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-7 h-7 rounded-xl bg-white/20 text-xs font-black flex items-center justify-center">
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span className="text-sm sm:text-base font-bold text-white">
                                {opt.text}
                              </span>
                            </div>

                            {isRevealed && isCorrect && (
                              <div className="flex items-center gap-1 text-xs font-bold text-emerald-300 bg-emerald-950/80 px-2.5 py-1 rounded-full">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                <span>Correct</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 rounded-3xl bg-white/5 border border-white/15 text-center space-y-2">
                      <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-[#FF319F]/20 text-[#FFC48A]">
                        {currentQuestion.type.replace('_', ' ')}
                      </span>
                      <p className="text-sm font-bold text-white">
                        Students are submitting responses on their devices.
                      </p>
                      <p className="text-xs text-white/60">
                        {answeredCount} of {participantsList.length} response(s) received so far.
                      </p>
                    </div>
                  )
                )}

                {/* Explanation box when revealed */}
                {activeSession.showQuestionAnswers && currentQuestion.explanation && (
                  <div className="p-4 rounded-2xl bg-white/10 border border-white/20 text-xs text-[#FFC48A] text-center animate-in fade-in">
                    <span className="font-bold text-white">Teacher Takeaway: </span>
                    {currentQuestion.explanation}
                  </div>
                )}
              </div>

              {/* LIVE STUDENT ANSWER STATUS LIST */}
              <aside className="lg:col-span-1 bg-white/5 rounded-3xl border border-white/15 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FFC48A]">
                      Live Student Responses
                    </h3>
                    <p className="text-[11px] text-white/65 mt-0.5">
                      {answeredCount} marked &middot; {waitingCount} waiting
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowLiveGrades((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                      showLiveGrades || activeSession.showQuestionAnswers
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-white/10 text-white/80 border-white/20 hover:bg-white/20'
                    }`}
                    title="Toggle showing answer correctness and selection next to each student"
                  >
                    {showLiveGrades || activeSession.showQuestionAnswers ? (
                      <Eye className="w-3 h-3" />
                    ) : (
                      <EyeOff className="w-3 h-3" />
                    )}
                    <span>{showLiveGrades || activeSession.showQuestionAnswers ? 'Grades On' : 'Show Grades'}</span>
                  </button>
                </div>

                {orderedStudents.length === 0 ? (
                  <div className="py-8 text-center text-xs text-white/50">
                    Waiting for students to join with PIN <strong className="text-white">{activeSession.joinCode}</strong>...
                  </div>
                ) : (
                  <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {orderedStudents.map((p) => {
                      const ans = p.answers?.[currentQuestion.id];
                      const isActivelyMarking = !ans && activeMarking[p.id] === currentQuestion.id;
                      const showGradeDetails = showLiveGrades || activeSession.showQuestionAnswers;
                      const meta = getStudentRowMeta(ans, currentQuestion, isActivelyMarking, showGradeDetails);

                      return (
                        <li
                          key={p.id}
                          className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border transition-colors ${meta.rowClass}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${meta.iconWrapClass}`}
                              title={meta.iconTitle}
                            >
                              {meta.iconKind === 'buffering' && (
                                <Loader2 className="w-4 h-4 text-amber-300 animate-spin" aria-label="Buffering" />
                              )}
                              {meta.iconKind === 'review' && (
                                <Clock className="w-4 h-4 text-amber-300" aria-label="Pending Review" />
                              )}
                              {meta.iconKind === 'wrong' && (
                                <XCircle className="w-4 h-4 text-rose-400" aria-label="Incorrect Answer" />
                              )}
                              {meta.iconKind === 'marked' && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-label="Answer marked" />
                              )}
                            </span>

                            <span className="text-lg shrink-0">{p.avatar}</span>

                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">{p.name}</p>
                              <p className="text-[10px] text-white/60 truncate">{meta.subtitle}</p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${meta.pillClass}`}
                          >
                            {meta.showCheckPillIcon && <Check className="w-3 h-3" />}
                            <span>{meta.pillLabel}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </aside>
            </div>

            {/* Bottom Host Control Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void togglePauseSession(activeSession.joinCode, timeLeft)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    activeSession.isPaused
                      ? 'bg-amber-400 text-[#3D172D] border-amber-300 font-extrabold'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                  }`}
                >
                  {activeSession.isPaused ? (
                    <Play className="w-3.5 h-3.5 inline mr-1.5 fill-current" />
                  ) : (
                    <Pause className="w-3.5 h-3.5 inline mr-1.5" />
                  )}
                  <span>{activeSession.isPaused ? 'Resume Quiz' : 'Pause Quiz'}</span>
                </button>

                <button
                  onClick={() => toggleRevealAnswers(activeSession.joinCode)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold border transition-colors ${
                    activeSession.showQuestionAnswers
                      ? 'bg-emerald-500 text-[#3D172D] border-emerald-400 font-extrabold'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 inline mr-1.5" />
                  <span>{activeSession.showQuestionAnswers ? 'Hide Answers' : 'Reveal Answers'}</span>
                </button>

                <button
                  onClick={() => toggleLeaderboard(activeSession.joinCode)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold border transition-colors ${
                    activeSession.showLeaderboard
                      ? 'bg-amber-400 text-black border-amber-300 font-extrabold'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 inline mr-1.5" />
                  <span>{activeSession.showLeaderboard ? 'Back to Question' : 'Show Leaderboard'}</span>
                </button>
              </div>

              {activeSession.currentQuestionIndex < totalQuestions - 1 ? (
                <button
                  onClick={handleNextQuestion}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-lg shadow-[#FF319F]/30 hover:scale-105 transition-all"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleEndSession}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/30 hover:scale-105 transition-all"
                >
                  <span>Finish & Generate Report</span>
                  <StopCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
        {/* STATE 3: SESSION COMPLETED OR NO QUESTIONS */}
        {(activeSession.status === 'completed' ||
          (activeSession.status === 'in_progress' && !currentQuestion)) && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
            <Trophy className="w-14 h-14 text-amber-400" />
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-4xl font-black text-white">
                {activeSession.status === 'completed' ? 'Live Session Completed' : activeResource.title}
              </h2>
              <p className="text-xs text-[#FFC48A]/80 max-w-md mx-auto">
                {activeSession.status === 'completed'
                  ? `Session ${activeSession.joinCode} has finished with ${participantsList.length} participant(s).`
                  : 'This activity has no interactive questions yet. Generate a report or return to sessions.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleEndSession}
                className="px-6 py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] cursor-pointer"
              >
                View Reports &amp; Outcomes
              </button>
              <Link
                to="/teacher/sessions"
                className="px-6 py-3 rounded-full text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20"
              >
                Back to Sessions
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* QR Code Modal for Mobile Quick Join */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center text-[#3D172D] space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="space-y-1">
              <h3 className="text-lg font-black">Scan to Join Live Class</h3>
              <p className="text-xs text-[#756873]">
                Point any phone or tablet camera to open the student join screen.
              </p>
            </div>

            <div className="p-4 bg-[#FFF8F4] rounded-2xl border border-[#E8DDE4] inline-block mx-auto">
              <div className="bg-white p-2 rounded-xl border border-[#E8DDE4] flex items-center justify-center shadow-xs">
                <QrCodeSvg
                  value={joinUrl}
                  label={`QR code to join session ${activeSession.joinCode}`}
                  className="w-56 h-56"
                />
              </div>
            </div>

            <div>
              <p className="text-2xl font-black tracking-widest text-[#FF319F] font-mono">
                {activeSession.joinCode}
              </p>
              <p className="text-[11px] text-[#756873] mt-1 break-all">{joinUrl}</p>
              {isLocalHost && (
                <p className="mt-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-800">
                  On localhost: external phones on Wi-Fi need your LAN IP or deployed URL instead of localhost.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-3 rounded-full text-xs font-bold bg-[#FFF8F4] border border-[#E8DDE4] text-[#3D172D] hover:bg-[#FCEFF7] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#FF319F]" />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => void downloadQrPng(joinUrl, `quizbee-${activeSession.joinCode}-qr.png`)}
                className="py-2.5 px-3 rounded-full text-xs font-bold bg-[#FFF8F4] border border-[#E8DDE4] text-[#3D172D] hover:bg-[#FCEFF7] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>Download QR</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="w-full py-2.5 rounded-full text-xs font-bold bg-[#3D172D] text-white hover:bg-[#21151E] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

