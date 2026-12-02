import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { soundManager } from '../../utils/audio';
import { getSocket } from '../../utils/socket';
import {
  Volume2,
  VolumeX,
  Clock,
  Sparkles,
  Flame,
  CheckCircle2,
  XCircle,
  Trophy,
  ArrowRight,
  HelpCircle,
  Check,
} from 'lucide-react';

export const PlayRoomPage: React.FC = () => {
  const { sessionId, activityId } = useParams<{ sessionId?: string; activityId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { getSession, getResource, submitAnswer, sessions, currentUser, createSession, joinSession } = useQuizbee();

  const matchingSessionForActivity = activityId
    ? Object.values(sessions).find((s) => s.resourceId === activityId && s.status !== 'completed')
    : undefined;

  const cleanCode = (sessionId || matchingSessionForActivity?.joinCode || 'QUIZ88').toUpperCase();
  const session = getSession(cleanCode) || sessions['QUIZ88'];
  const directResource = activityId ? getResource(activityId) : undefined;
  const resource = directResource || (session ? getResource(session.resourceId) : undefined);

  useEffect(() => {
    if (activityId && directResource && !matchingSessionForActivity) {
      const created = createSession(directResource.id, 'live_participant', {});
      joinSession(created.joinCode, currentUser.name, '🐝');
    }
  }, [activityId]);

  const participantId = searchParams.get('pid') || Object.keys(session?.participants || {})[0] || 'p_1';
  const participant = session?.participants[participantId] || (session ? Object.values(session.participants)[0] : undefined);

  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; points: number } | null>(null);
  const [muted, setMuted] = useState(soundManager.getMuted());
  const [localQuestionIndex, setLocalQuestionIndex] = useState(session?.currentQuestionIndex || 0);

  // Join Socket.io learner room on mount
  useEffect(() => {
    try {
      getSocket().emit('join-session', {
        sessionCode: cleanCode,
        participant: participant || { id: participantId, name: 'Participant' },
        role: 'learner',
      });
    } catch {}
  }, [cleanCode, participantId]);

  // Sync when host changes question
  useEffect(() => {
    if (session) {
      if (session.status === 'completed') {
        navigate(`/results/${session.joinCode}?pid=${participantId}`);
      } else if (session.currentQuestionIndex !== localQuestionIndex) {
        setLocalQuestionIndex(session.currentQuestionIndex);
        setSelectedOptionIds([]);
        setHasSubmitted(false);
        setFeedback(null);
      }
    }
  }, [session?.currentQuestionIndex, session?.status]);

  if (!session || !resource || !participant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6 text-center">
        <div className="max-w-md space-y-4">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto" />
          <h2 className="text-xl font-bold">Connecting to Game Arena...</h2>
          <p className="text-xs text-white/70">
            If this takes more than a moment, re-enter your code on the join screen.
          </p>
          <Link to="/join" className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D] inline-block">
            Re-enter PIN
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion = resource.questions[localQuestionIndex];
  const totalQuestions = resource.questions.length;

  const handleSelectOption = (optId: string) => {
    if (hasSubmitted) return;

    if (currentQuestion.type === 'multiple_select') {
      if (selectedOptionIds.includes(optId)) {
        setSelectedOptionIds(selectedOptionIds.filter((id) => id !== optId));
      } else {
        setSelectedOptionIds([...selectedOptionIds, optId]);
      }
    } else {
      setSelectedOptionIds([optId]);
      handleAnswerSubmit([optId]);
    }
  };

  const handleAnswerSubmit = (optionsToSubmit = selectedOptionIds) => {
    if (hasSubmitted || !currentQuestion) return;

    let correct = false;
    if (currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'true_false') {
      const correctOpt = currentQuestion.options.find((o) => o.isCorrect);
      correct = Boolean(correctOpt && optionsToSubmit.includes(correctOpt.id));
    } else if (currentQuestion.type === 'multiple_select') {
      const correctOptIds = currentQuestion.options.filter((o) => o.isCorrect).map((o) => o.id);
      correct =
        optionsToSubmit.length === correctOptIds.length &&
        optionsToSubmit.every((id) => correctOptIds.includes(id));
    } else {
      correct = true;
    }

    const points = correct ? currentQuestion.points || 100 : 0;

    if (correct) {
      soundManager.playCorrect();
    } else {
      soundManager.playIncorrect();
    }

    setFeedback({ isCorrect: correct, points });
    setHasSubmitted(true);

    submitAnswer(session.joinCode, participant.id, currentQuestion.id, optionsToSubmit);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#21151E] text-white selection:bg-[#FF319F] justify-between">
      {/* Top Player HUD Bar */}
      <header className="h-16 px-4 sm:px-6 bg-[#2B1020] border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{participant.avatar}</span>
          <div>
            <p className="text-xs font-bold text-white leading-tight">{participant.name}</p>
            <p className="text-[10px] text-[#FFC48A]">
              Score: <strong className="font-mono text-white">{participant.score}</strong> pts
            </p>
          </div>
        </div>

        {/* Streaks & Sound Toggle */}
        <div className="flex items-center gap-3">
          {participant.streak > 0 && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-bold animate-bounce">
              <Flame className="w-3.5 h-3.5 fill-current text-amber-400" />
              <span>{participant.streak}x Streak!</span>
            </div>
          )}

          <button
            onClick={() => {
              const m = soundManager.toggleMute();
              setMuted(m);
            }}
            className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Main Arena */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 max-w-2xl w-full mx-auto">
        {/* STATE 1: WAITING IN LOBBY */}
        {session.status === 'waiting' && (
          <div className="text-center space-y-6 animate-in zoom-in-95">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#FF319F] to-[#FFC48A] flex items-center justify-center text-5xl mx-auto shadow-2xl shadow-[#FF319F]/30 animate-pulse">
              {participant.avatar}
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                You're in, {participant.name}!
              </h1>
              <p className="text-xs text-[#FFC48A]/80 max-w-sm mx-auto">
                Keep this screen open. The activity will automatically launch as soon as the trainer clicks "Start".
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 text-xs text-white/70">
              Activity: <strong className="text-white">{resource.title}</strong>
            </div>
          </div>
        )}

        {/* STATE 2: ACTIVE QUESTION */}
        {session.status === 'in_progress' && currentQuestion && (
          <div className="w-full flex-1 flex flex-col justify-between py-4 space-y-6 animate-in fade-in">
            {/* Question Counter & Prompt */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#FFC48A]">
                <span className="font-bold uppercase tracking-wider">
                  Question {localQuestionIndex + 1} of {totalQuestions}
                </span>
                <span className="font-mono">{currentQuestion.points} pts</span>
              </div>

              <div className="p-6 sm:p-8 rounded-3xl bg-white/10 border border-white/15 text-center shadow-xl">
                <h2 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                  {currentQuestion.prompt}
                </h2>
              </div>
            </div>

            {/* Answer Feedback Animation Overlay */}
            {hasSubmitted && feedback && (
              <div
                className={`p-5 rounded-3xl border text-center space-y-2 animate-in zoom-in-95 ${
                  feedback.isCorrect
                    ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
                    : 'bg-rose-950/90 border-rose-500 text-rose-200'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-400" />
                  )}
                  <span className="text-base font-black">
                    {feedback.isCorrect ? 'Correct! Excellent response.' : 'Not quite right this time.'}
                  </span>
                </div>
                {feedback.isCorrect && (
                  <p className="text-xs text-emerald-300 font-bold">
                    +{feedback.points} points awarded!
                  </p>
                )}
                {currentQuestion.explanation && (
                  <p className="text-xs opacity-90 pt-1 text-white/80">
                    <strong className="text-white">Explanation: </strong>
                    {currentQuestion.explanation}
                  </p>
                )}
              </div>
            )}

            {/* Choices Grid */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, oIdx) => {
                  const colors = [
                    'bg-rose-800/40 border-rose-500/30 hover:bg-rose-800/60 active:scale-98',
                    'bg-blue-800/40 border-blue-500/30 hover:bg-blue-800/60 active:scale-98',
                    'bg-amber-800/40 border-amber-500/30 hover:bg-amber-800/60 active:scale-98',
                    'bg-emerald-800/40 border-emerald-500/30 hover:bg-emerald-800/60 active:scale-98',
                  ];
                  const color = colors[oIdx % colors.length];
                  const isSelected = selectedOptionIds.includes(opt.id);

                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleSelectOption(opt.id)}
                      disabled={hasSubmitted}
                      className={`p-5 rounded-2xl border text-left font-bold text-sm transition-all flex items-center justify-between cursor-pointer disabled:cursor-not-allowed ${color} ${
                        isSelected
                          ? 'ring-4 ring-[#FF319F] bg-[#FF319F]/30 border-[#FF319F]'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-white/20 text-xs font-black flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span>{opt.text}</span>
                      </div>
                      {isSelected && <Check className="w-5 h-5 text-[#FF319F] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Submit for multiple select */}
              {currentQuestion.type === 'multiple_select' && !hasSubmitted && (
                <button
                  onClick={() => handleAnswerSubmit()}
                  disabled={selectedOptionIds.length === 0}
                  className="w-full py-3.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all disabled:opacity-50"
                >
                  Submit Selections ({selectedOptionIds.length} chosen)
                </button>
              )}
            </div>

            {/* Waiting for Next Question Banner */}
            {hasSubmitted && (
              <div className="text-center text-xs text-[#FFC48A] py-2 animate-pulse">
                Answer recorded! Waiting for the trainer to advance to the next item...
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="h-12 px-6 flex items-center justify-between text-xs text-white/40 border-t border-white/5">
        <span>PIN: {session.joinCode}</span>
        <span>Quizbee Real-Time Participation</span>
      </footer>
    </div>
  );
};

