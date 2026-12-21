import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { soundManager } from '../../utils/audio';
import { getSocket } from '../../utils/socket';
import { getPlayerToken, getPlayerPidForSession } from '../../utils/api';
import { QuestionPlayer } from '../../questionTypes/QuestionPlayer';
import { AccommodationControls } from '../../accommodations/AccommodationProvider';
import { computeRemainingSeconds } from '../../../shared/sessionTimer';
import type { SubmissionResponse } from '../../types';
import {
  Volume2,
  VolumeX,
  Clock,
  PauseCircle,
  Sparkles,
  CheckCircle2,
  Trophy,
  ArrowRight,
  HelpCircle,
  Check,
} from 'lucide-react';

export const PlayRoomPage: React.FC = () => {
  const { sessionId, activityId } = useParams<{ sessionId?: string; activityId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    getSession,
    fetchSessionByCode,
    getResource,
    submitAnswer,
    sessions,
    currentUser,
    startSelfPlaySession,
    completeSelfPlaySession,
  } = useQuizbee();

  const [selfPlayInfo, setSelfPlayInfo] = useState<{ code: string; pid: string } | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(false);

  const matchingSessionForActivity = activityId
    ? Object.values(sessions).find((s) => s.resourceId === activityId && s.status !== 'completed')
    : undefined;

  const cleanCode = (sessionId || selfPlayInfo?.code || matchingSessionForActivity?.joinCode || '')
    .toUpperCase()
    .trim();
  const session = cleanCode ? getSession(cleanCode) : undefined;
  const directResource = activityId ? getResource(activityId) : undefined;
  const resource =
    directResource ||
    (session as any)?.resource ||
    (session ? getResource(session.resourceId) : undefined);

  useEffect(() => {
    if (cleanCode && !getSession(cleanCode)) {
      setIsLoadingSession(true);
      void fetchSessionByCode(cleanCode).finally(() => setIsLoadingSession(false));
    }
  }, [cleanCode]);

  const assignmentId = searchParams.get('assignmentId') || undefined;

  useEffect(() => {
    if (!activityId || selfPlayInfo || matchingSessionForActivity) return;
    let cancelled = false;
    setLaunchError(null);
    setIsLoadingSession(true);
    (async () => {
      try {
        const launched = await startSelfPlaySession(activityId, '🐝', assignmentId);
        if (!cancelled) {
          setSelfPlayInfo({ code: launched.session.joinCode, pid: launched.participantId });
        }
      } catch (err: any) {
        if (!cancelled) {
          setLaunchError(err?.message || 'Unable to start this activity.');
        }
      } finally {
        if (!cancelled) setIsLoadingSession(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activityId]);

  const storedPid = cleanCode ? getPlayerPidForSession(cleanCode) : null;
  const userMatchedPid =
    session && currentUser?.id
      ? Object.values(session.participants || {}).find((p) => p.userId === currentUser.id)?.id
      : undefined;
  const queryPid = searchParams.get('pid');
  const participantId =
    selfPlayInfo?.pid ||
    (storedPid && session?.participants?.[storedPid] ? storedPid : null) ||
    userMatchedPid ||
    (queryPid && session?.participants?.[queryPid] ? queryPid : null) ||
    '';
  const participant = participantId && session ? session.participants?.[participantId] : undefined;

  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [questionResponse, setQuestionResponse] = useState<SubmissionResponse | undefined>(undefined);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<{
    recorded: boolean;
    needsManualGrading?: boolean;
  } | null>(null);
  const [muted, setMuted] = useState(soundManager.getMuted());
  const [localQuestionIndex, setLocalQuestionIndex] = useState(session?.currentQuestionIndex || 0);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const lastActivitySentRef = useRef<string | null>(null);

  // Join Socket.io learner room on mount & reconnect using signed playerToken
  useEffect(() => {
    const pToken = getPlayerToken();
    if (!pToken || !cleanCode) return;
    const socket = getSocket();
    const joinAsPlayer = () => {
      try {
        const latestToken = getPlayerToken();
        if (!latestToken) return;
        socket.emit('join-session', {
          sessionCode: cleanCode,
          playerToken: latestToken,
          role: 'learner',
        });
      } catch {}
    };
    joinAsPlayer();
    socket.on('connect', joinAsPlayer);
    return () => {
      socket.off('connect', joinAsPlayer);
    };
  }, [cleanCode, participantId]);

  // Sync question index when host advances instructor-paced sessions
  useEffect(() => {
    if (!session) return;
    if (session.status === 'completed') {
      navigate(`/results/${session.joinCode}${participantId ? `?pid=${participantId}` : ''}`, {
        replace: true,
      });
      return;
    }
    if (
      session.mode !== 'live_participant' &&
      session.mode !== 'async_assignment' &&
      session.currentQuestionIndex !== localQuestionIndex
    ) {
      setLocalQuestionIndex(session.currentQuestionIndex);
      setSelectedOptionIds([]);
      setQuestionResponse(undefined);
      setHasSubmitted(false);
      setFeedback(null);
    }
  }, [session?.currentQuestionIndex, session?.status, session?.mode]);

  // Synchronize live countdown timer and freeze while paused by instructor
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return;
    const currentQ = (resource?.questions || [])[localQuestionIndex];
    const extraMult = Number((session as any)?.accommodations?.extraTimeMultiplier) || 1;
    const initialRemaining = computeRemainingSeconds(session, currentQ, extraMult);
    setTimeLeft(initialRemaining);

    if (session.isPaused || session.mode !== 'live_instructor') {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [
    session?.status,
    session?.mode,
    session?.isPaused,
    session?.questionStartedAt,
    session?.remainingSecondsOnPause,
    localQuestionIndex,
    resource?.id,
  ]);

  if (launchError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6 text-center">
        <div className="max-w-md space-y-4">
          <HelpCircle className="w-12 h-12 text-rose-400 mx-auto" />
          <h2 className="text-xl font-bold">Could Not Launch Activity</h2>
          <p className="text-xs text-white/70">{launchError}</p>
          <Link
            to="/learn"
            className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D] inline-block"
          >
            Back to Learner Hub
          </Link>
        </div>
      </div>
    );
  }

  if (isLoadingSession && (!session || !resource)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6 text-center">
        <div className="max-w-md space-y-3">
          <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="text-lg font-bold">Connecting to Game Arena...</h2>
        </div>
      </div>
    );
  }

  if (!session || !resource || !participant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6 text-center">
        <div className="max-w-md space-y-4">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto" />
          <h2 className="text-xl font-bold">
            {session ? 'Player Registration Required' : 'Session Not Found'}
          </h2>
          <p className="text-xs text-white/70">
            {session
              ? `Enter your display name to join session ${session.joinCode} with your own player token.`
              : 'Enter a valid live PIN or launch an assigned activity from your portal.'}
          </p>
          <Link
            to={session ? `/join/${session.joinCode}` : '/join'}
            className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D] inline-block"
          >
            {session ? `Join Session ${session.joinCode}` : 'Enter Session PIN'}
          </Link>
        </div>
      </div>
    );
  }

  const questionsList = resource.questions || [];
  const currentQuestion = questionsList[localQuestionIndex];
  const totalQuestions = questionsList.length;

  const isSelfPacedMode = Boolean(
    session.selfPlay || session.mode === 'async_assignment' || session.mode === 'live_participant'
  );
  const answeredProgress = Math.max(
    participant.answeredCount ?? 0,
    Object.keys(participant.answers || {}).length,
    hasSubmitted ? 1 : 0
  );

  const instantSubmitTypes = new Set(['multiple_choice', 'true_false', 'poll']);

  const handlePlayerChange = (nextResp: SubmissionResponse) => {
    if (hasSubmitted || !currentQuestion || session.isPaused) return;
    setQuestionResponse(nextResp);
    if (nextResp.selectedOptionIds) {
      setSelectedOptionIds(nextResp.selectedOptionIds);
    }
    if (instantSubmitTypes.has(currentQuestion.type) && nextResp.selectedOptionIds?.length) {
      void handleAnswerSubmit(nextResp.selectedOptionIds, nextResp);
      return;
    }
    if (session && lastActivitySentRef.current !== currentQuestion.id) {
      lastActivitySentRef.current = currentQuestion.id;
      try {
        getSocket().emit('player-activity', {
          sessionCode: session.joinCode,
          playerToken: getPlayerToken(),
          questionId: currentQuestion.id,
          active: true,
        });
      } catch {}
    }
  };

  const handleAnswerSubmit = async (
    optionsToSubmit = selectedOptionIds,
    responseToSubmit: SubmissionResponse | undefined = questionResponse
  ) => {
    if (hasSubmitted || !currentQuestion || session.isPaused) return;
    setHasSubmitted(true);

    // Server-authoritative grading only — keep score & correctness hidden until test submission
    const result = await submitAnswer(
      session.joinCode,
      participant.id,
      currentQuestion.id,
      optionsToSubmit,
      responseToSubmit?.textAnswer,
      responseToSubmit
    );
    const needsManualGrading = Boolean(result?.needsManualGrading);

    setFeedback({
      recorded: true,
      needsManualGrading,
    });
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
              Answered:{' '}
              <strong className="font-mono text-white">
                {answeredProgress} / {totalQuestions || 1}
              </strong>
            </p>
          </div>
        </div>

        {/* Mode & Sound Toggle */}
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-bold text-[#FFC48A] border border-white/15">
            In Progress
          </span>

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
                Keep this screen open. The activity will automatically launch as soon as your teacher clicks "Start".
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 text-xs text-white/70">
              Activity: <strong className="text-white">{resource.title}</strong>
            </div>
          </div>
        )}

        {/* STATE 1B: COMPLETED REDIRECT FALLBACK */}
        {session.status === 'completed' && (
          <div className="text-center space-y-4">
            <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin mx-auto" />
            <h2 className="text-lg font-bold text-white">Wrapping up your score...</h2>
            <Link
              to={`/results/${session.joinCode}?pid=${participant.id}`}
              className="inline-block px-6 py-2.5 rounded-full text-xs font-black bg-[#FF319F] text-[#3D172D]"
            >
              View Results
            </Link>
          </div>
        )}

        {/* STATE 1C: NO-QUESTION ACTIVITY (SLIDE / WORKSHEET REVIEW) */}
        {session.status === 'in_progress' && !currentQuestion && (
          <div className="w-full max-w-lg bg-white/10 border border-white/15 rounded-3xl p-8 text-center space-y-5">
            <h2 className="text-xl font-black text-white">{resource.title}</h2>
            <p className="text-xs text-[#FFC48A]/90">
              {resource.description || 'Review completed. Click below to record your completion.'}
            </p>
            <button
              type="button"
              onClick={async () => {
                if (session.hostId && currentUser?.id && session.hostId === currentUser.id) {
                  await completeSelfPlaySession(session.joinCode);
                }
                navigate(`/results/${session.joinCode}?pid=${participant.id}`);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FFC48A] hover:bg-amber-300 cursor-pointer"
            >
              <span>Complete &amp; View Results</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STATE 2: ACTIVE QUESTION */}
        {session.status === 'in_progress' && currentQuestion && (
          <div className="w-full flex-1 flex flex-col justify-between py-4 space-y-6 animate-in fade-in">
            {/* Question Counter & Prompt */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#FFC48A]">
                <span className="font-bold uppercase tracking-wider">
                  Question {localQuestionIndex + 1} of {totalQuestions}
                </span>
                <div className="flex items-center gap-3">
                  {session.mode === 'live_instructor' && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono font-bold ${
                        session.isPaused
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : timeLeft <= 5
                          ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
                          : 'bg-white/10 border-white/20 text-white'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      <span>{session.isPaused ? `PAUSED · ${timeLeft}s` : `${timeLeft}s`}</span>
                    </span>
                  )}
                  <span className="font-mono">{currentQuestion.points} pts</span>
                </div>
              </div>

              <AccommodationControls compact promptText={currentQuestion.prompt} />

              <div className="p-6 sm:p-8 rounded-3xl bg-white/10 border border-white/15 text-center shadow-xl">
                <h2 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                  {currentQuestion.prompt}
                </h2>
              </div>
            </div>

            {/* Neutral Answer Recorded Banner (Score & Correct Count Shown After Full Submission) */}
            {hasSubmitted && feedback && (
              <div
                data-testid="answer-recorded-banner"
                className="p-5 rounded-3xl border bg-white/10 border-white/25 text-white text-center space-y-1.5 animate-in zoom-in-95"
              >
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#FFC48A]" />
                  <span className="text-base font-black">
                    {feedback.needsManualGrading
                      ? 'Response Recorded (Pending Review)'
                      : 'Answer Recorded'}
                  </span>
                </div>
                <p className="text-xs text-[#FFC48A]/90">
                  {session.mode === 'live_instructor'
                    ? 'Your response is saved. Your score and correct count will be shown after the quiz ends.'
                    : 'Your response is saved. Your score and how many you got correct will appear after you submit the test.'}
                </p>
              </div>
            )}

            {session.isPaused && (
              <div className="p-5 rounded-3xl bg-amber-500/20 border border-amber-400/50 text-center space-y-2 animate-in fade-in">
                <PauseCircle className="w-9 h-9 text-amber-300 mx-auto" />
                <h3 className="text-base font-black text-white">Question Paused by Teacher</h3>
                <p className="text-xs text-amber-100/90 max-w-md mx-auto">
                  Your timer is frozen at <strong className="font-mono">{timeLeft}s</strong>. Answering is temporarily locked until your teacher resumes the quiz.
                </p>
              </div>
            )}

            {/* Registry-driven Question Player */}
            <div className={`space-y-3 ${session.isPaused ? 'opacity-45 pointer-events-none select-none' : ''}`}>
              <QuestionPlayer
                question={currentQuestion}
                value={questionResponse}
                onChange={handlePlayerChange}
                disabled={hasSubmitted || Boolean(session.isPaused)}
              />

              {!instantSubmitTypes.has(currentQuestion.type) && !hasSubmitted && !session.isPaused && (
                <button
                  type="button"
                  onClick={() => handleAnswerSubmit()}
                  disabled={!questionResponse}
                  className="w-full py-3.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all disabled:opacity-50 cursor-pointer"
                >
                  Submit Answer
                </button>
              )}
            </div>

            {/* Next step or wait banner */}
            {hasSubmitted && (
              isSelfPacedMode ? (
                <button
                  onClick={async () => {
                    if (localQuestionIndex + 1 < totalQuestions) {
                      setLocalQuestionIndex((prev) => prev + 1);
                      setSelectedOptionIds([]);
                      setQuestionResponse(undefined);
                      setHasSubmitted(false);
                      setFeedback(null);
                    } else {
                      if (
                        session.selfPlay ||
                        session.mode === 'async_assignment' ||
                        (session.hostId && currentUser?.id && session.hostId === currentUser.id)
                      ) {
                        await completeSelfPlaySession(session.joinCode);
                      }
                      navigate(`/results/${session.joinCode}?pid=${participant.id}`, { replace: true });
                    }
                  }}
                  className="w-full py-3.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FFC48A] hover:bg-amber-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {localQuestionIndex + 1 < totalQuestions ? 'Next Question' : 'Submit Test & View Results'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="text-center text-xs text-[#FFC48A] py-2 animate-pulse">
                  Answer recorded! Waiting for your teacher to advance to the next item...
                </div>
              )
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

