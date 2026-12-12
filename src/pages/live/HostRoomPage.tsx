import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { soundManager } from '../../utils/audio';
import { getSocket } from '../../utils/socket';
import {
  Users,
  Play,
  ArrowRight,
  Eye,
  Trophy,
  StopCircle,
  Clock,
  Sparkles,
  QrCode,
  Volume2,
  VolumeX,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Flame,
} from 'lucide-react';

export const HostRoomPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { getSession, fetchSessionByCode, getResource, startSession, advanceSessionQuestion, toggleRevealAnswers, toggleLeaderboard, endSession, sessions, addToast } = useQuizbee();
  const navigate = useNavigate();

  const cleanCode = (sessionId || '').toUpperCase().trim();
  const session = cleanCode ? getSession(cleanCode) : undefined;
  const resource = session ? getResource(session.resourceId) : undefined;

  const [copiedLink, setCopiedLink] = useState(false);
  const [muted, setMuted] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [showQrModal, setShowQrModal] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(false);

  // Fetch & join Socket.io host room on mount
  useEffect(() => {
    if (!cleanCode) return;
    if (!getSession(cleanCode)) {
      setIsLoadingSession(true);
      void fetchSessionByCode(cleanCode).finally(() => setIsLoadingSession(false));
    }
    try {
      getSocket().emit('join-session', { sessionCode: cleanCode, role: 'host' });
    } catch {}
  }, [cleanCode]);

  const activeSession = session;
  const activeResource = resource || (activeSession ? getResource(activeSession.resourceId) : undefined);

  // Timer countdown when question in progress
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'in_progress') return;

    const currentQ = activeResource?.questions?.[activeSession.currentQuestionIndex];
    const initialTime = currentQ?.timeLimitSeconds || 30;
    setTimeLeft(initialTime);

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
  }, [activeSession?.currentQuestionIndex, activeSession?.status]);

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
          <Link to="/trainer/library" className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]">
            Go to Library
          </Link>
        </div>
      </div>
    );
  }

  const participantsList = Object.values(activeSession.participants || {});
  const questions = activeResource.questions || [];
  const currentQuestion = questions[activeSession.currentQuestionIndex];
  const totalQuestions = questions.length;

  // Count how many participants answered current question
  const answeredCount = participantsList.filter(
    (p) => currentQuestion && p.answers?.[currentQuestion.id]
  ).length;

  const handleCopyLink = () => {
    const joinUrl = `${window.location.origin}/join/${activeSession.joinCode}`;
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
    void advanceSessionQuestion(activeSession.joinCode, questions.length);
  };

  const handleEndSession = async () => {
    const report = await endSession(activeSession.joinCode);
    if (report) {
      navigate(`/trainer/reports/${report.id}`);
    } else {
      navigate('/trainer/reports');
    }
  };

  // Sorted leaderboard
  const sortedLeaderboard = [...participantsList].sort((a, b) => (b.score || 0) - (a.score || 0));

  return (
    <div className="min-h-screen flex flex-col bg-[#21151E] text-white selection:bg-[#FF319F]">
      {/* Top Host Bar */}
      <header className="h-16 px-6 bg-[#2B1020] border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link to="/trainer/sessions" className="flex items-center gap-2 group">
            <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <span className="text-xs font-black uppercase tracking-wider text-rose-400">
              Live Trainer Control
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
            <div className="space-y-3">
              <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#FFC48A] border border-[#FF319F]/40">
                Join URL: quizbee.live or {window.location.host}/join
              </span>
              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">
                Game PIN: <span className="text-[#FF319F]">{activeSession.joinCode}</span>
              </h1>
              <p className="text-sm text-[#FFC48A]/80 max-w-md mx-auto">
                Ask participants to navigate to the link or enter the PIN on their phones or laptops.
              </p>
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

                <div className="flex items-center gap-4">
                  {/* Timer Ring */}
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-mono font-bold">
                    <Clock className="w-3.5 h-3.5 text-[#FF319F]" />
                    <span className={timeLeft <= 5 ? 'text-rose-400 text-sm font-extrabold animate-pulse' : 'text-white'}>
                      {timeLeft}s
                    </span>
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
            </div>

            {/* IF SHOWING LEADERBOARD */}
            {activeSession.showLeaderboard ? (
              <div className="bg-white/10 rounded-3xl border border-white/15 p-6 sm:p-8 space-y-4 max-w-2xl mx-auto w-full animate-in zoom-in-95">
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
              /* ANSWER CHOICES GRID */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(currentQuestion.options || []).map((opt, oIdx) => {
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
            )}

            {/* Explanation box when revealed */}
            {activeSession.showQuestionAnswers && currentQuestion.explanation && (
              <div className="p-4 rounded-2xl bg-white/10 border border-white/20 text-xs text-[#FFC48A] text-center animate-in fade-in">
                <span className="font-bold text-white">Trainer Takeaway: </span>
                {currentQuestion.explanation}
              </div>
            )}

            {/* Bottom Host Control Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <div className="flex items-center gap-2">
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
      </main>

      {/* QR Code Modal for Mobile Quick Join */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center text-[#3D172D] space-y-4 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-black">Scan to Join Live Session</h3>
            <div className="p-4 bg-[#FFF8F4] rounded-2xl border border-[#E8DDE4] inline-block mx-auto">
              {/* SVG QR Code Simulation */}
              <div className="w-48 h-48 bg-white p-2 rounded-xl border border-[#E8DDE4] flex items-center justify-center shadow-xs">
                <svg viewBox="0 0 100 100" className="w-full h-full text-[#3D172D]">
                  <rect x="10" y="10" width="24" height="24" fill="currentColor" />
                  <rect x="14" y="14" width="16" height="16" fill="white" />
                  <rect x="18" y="18" width="8" height="8" fill="currentColor" />

                  <rect x="66" y="10" width="24" height="24" fill="currentColor" />
                  <rect x="70" y="14" width="16" height="16" fill="white" />
                  <rect x="74" y="18" width="8" height="8" fill="currentColor" />

                  <rect x="10" y="66" width="24" height="24" fill="currentColor" />
                  <rect x="14" y="70" width="16" height="16" fill="white" />
                  <rect x="18" y="74" width="8" height="8" fill="currentColor" />

                  <circle cx="50" cy="50" r="10" fill="#FF319F" />
                </svg>
              </div>
            </div>
            <div>
              <p className="text-2xl font-black tracking-widest text-[#FF319F] font-mono">
                {activeSession.joinCode}
              </p>
              <p className="text-xs text-[#756873] mt-1">Direct link: quizbee.live/{activeSession.joinCode}</p>
            </div>
            <button
              onClick={() => setShowQrModal(false)}
              className="w-full py-2.5 rounded-full text-xs font-bold bg-[#3D172D] text-white hover:bg-[#21151E]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

