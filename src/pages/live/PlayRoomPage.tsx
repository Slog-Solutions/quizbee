import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { soundManager } from '../../utils/audio';
import { getSocket } from '../../utils/socket';
import { getPlayerToken, getPlayerPidForSession } from '../../utils/api';
import { QuestionPlayer } from '../../questionTypes/QuestionPlayer';
import { AccommodationControls } from '../../accommodations/AccommodationProvider';
import type { SubmissionResponse } from '../../types';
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
  const resource = directResource || (session ? getResource(session.resourceId) : undefined);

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
    isCorrect: boolean;
    points: number;
    needsManualGrading?: boolean;
  } | null>(null);
  const [muted, setMuted] = useState(soundManager.getMuted());
  const [localQuestionIndex, setLocalQuestionIndex] = useState(session?.currentQuestionIndex || 0);

  // Join Socket.io learner room on mount using signed playerToken
  useEffect(() => {
    const pToken = getPlayerToken();
    if (!pToken || !cleanCode) return;
    try {
      getSocket().emit('join-session', {
        sessionCode: cleanCode,
        playerToken: pToken,
        role: 'learner',
      });
    } catch {}
  }, [cleanCode, participantId]);

  // Sync question index when host advances instructor-paced sessions
  useEffect(() => {
    if (!session) return;
    if (session.status === 'completed') {
      navigate(`/results/${session.joinCode}${participantId ? `?pid=${participantId}` : ''}`);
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

  const currentQuestion = resource.questions[localQuestionIndex];
  const totalQuestions = resource.questions.length;

  const instantSubmitTypes = new Set(['multiple_choice', 'true_false', 'poll']);

  const handlePlayerChange = (nextResp: SubmissionResponse) => {
    if (hasSubmitted || !currentQuestion) return;
    setQuestionResponse(nextResp);
    if (nextResp.selectedOptionIds) {
      setSelectedOptionIds(nextResp.selectedOptionIds);
    }
    if (instantSubmitTypes.has(currentQuestion.type) && nextResp.selectedOptionIds?.length) {
      void handleAnswerSubmit(nextResp.selectedOptionIds, nextResp);
    }
  };

  const handleAnswerSubmit = async (
    optionsToSubmit = selectedOptionIds,
    responseToSubmit: SubmissionResponse | undefined = questionResponse
  ) => {
    if (hasSubmitted || !currentQuestion) return;
    setHasSubmitted(true);

    // Server-authoritative grading only
    const result = await submitAnswer(
      session.joinCode,
      participant.id,
      currentQuestion.id,
      optionsToSubmit,
      responseToSubmit?.textAnswer,
      responseToSubmit
    );
    const correct = Boolean(result?.isCorrect);
    const points = Number(result?.pointsEarned || 0);
    const needsManualGrading = Boolean(result?.needsManualGrading);

    if (correct) {
      soundManager.playCorrect();
    } else if (!needsManualGrading) {
      soundManager.playIncorrect();
    }

    setFeedback({ isCorrect: correct, points, needsManualGrading });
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#FFC48A]">
                <span className="font-bold uppercase tracking-wider">
                  Question {localQuestionIndex + 1} of {totalQuestions}
                </span>
                <span className="font-mono">{currentQuestion.points} pts</span>
              </div>

              <AccommodationControls compact promptText={currentQuestion.prompt} />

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
                  feedback.needsManualGrading
                    ? 'bg-amber-950/90 border-amber-500 text-amber-200'
                    : feedback.isCorrect
                    ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
                    : 'bg-rose-950/90 border-rose-500 text-rose-200'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  {feedback.isCorrect || feedback.needsManualGrading ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-400" />
                  )}
                  <span className="text-base font-black">
                    {feedback.needsManualGrading
                      ? 'Submitted for instructor review!'
                      : feedback.isCorrect
                      ? 'Correct! Excellent response.'
                      : 'Not quite right this time.'}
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

            {/* Registry-driven Question Player */}
            <div className="space-y-3">
              <QuestionPlayer
                question={currentQuestion}
                value={questionResponse}
                onChange={handlePlayerChange}
                disabled={hasSubmitted}
              />

              {!instantSubmitTypes.has(currentQuestion.type) && !hasSubmitted && (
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
              session.mode === 'live_participant' || session.mode === 'async_assignment' ? (
                <button
                  onClick={async () => {
                    if (localQuestionIndex + 1 < totalQuestions) {
                      setLocalQuestionIndex((prev) => prev + 1);
                      setSelectedOptionIds([]);
                      setQuestionResponse(undefined);
                      setHasSubmitted(false);
                      setFeedback(null);
                    } else {
                      if (session.hostId && currentUser?.id && session.hostId === currentUser.id) {
                        await completeSelfPlaySession(session.joinCode);
                      }
                      navigate(`/results/${session.joinCode}?pid=${participant.id}`);
                    }
                  }}
                  className="w-full py-3.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FFC48A] hover:bg-amber-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {localQuestionIndex + 1 < totalQuestions ? 'Next Question' : 'Finish & View Results'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="text-center text-xs text-[#FFC48A] py-2 animate-pulse">
                  Answer recorded! Waiting for the trainer to advance to the next item...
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

