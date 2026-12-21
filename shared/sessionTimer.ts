export interface TimerQuestionLike {
  timeLimitSeconds?: number;
}

export interface TimerSessionLike {
  isPaused?: boolean;
  pausedAt?: string | null;
  questionStartedAt?: string | null;
  remainingSecondsOnPause?: number | null;
  settings?: {
    timerMultiplier?: number;
  };
}

/**
 * Resolves question countdown duration in seconds, honoring session timer multiplier.
 */
export function getQuestionDurationSeconds(
  question?: TimerQuestionLike | null,
  timerMultiplier = 1
): number {
  const raw = question?.timeLimitSeconds;
  const base = typeof raw === 'number' && raw > 0 ? raw : 30;
  const mult = Number(timerMultiplier) > 0 ? Number(timerMultiplier) : 1;
  return Math.max(5, Math.round(base * mult));
}

/**
 * Computes current remaining seconds from server-synchronized timestamps and pause state.
 */
export function computeRemainingSeconds(
  session?: TimerSessionLike | null,
  question?: TimerQuestionLike | null,
  extraTimeMultiplier = 1,
  nowMs = Date.now()
): number {
  const sessionMult = Number(session?.settings?.timerMultiplier) > 0 ? Number(session?.settings?.timerMultiplier) : 1;
  const hostBase = getQuestionDurationSeconds(question, sessionMult);
  const anchorHost =
    typeof session?.remainingSecondsOnPause === 'number' &&
    Number.isFinite(session.remainingSecondsOnPause)
      ? Math.max(0, session.remainingSecondsOnPause)
      : hostBase;

  const extraMult = Number(extraTimeMultiplier) > 0 ? Number(extraTimeMultiplier) : 1;
  let hostRemaining = Math.round(anchorHost);

  if (!session?.isPaused && session?.questionStartedAt) {
    const startedMs = Date.parse(session.questionStartedAt);
    if (Number.isFinite(startedMs)) {
      const elapsed = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
      hostRemaining = Math.max(0, Math.round(anchorHost - elapsed));
    }
  }

  return extraMult === 1 ? hostRemaining : Math.round(hostRemaining * extraMult);
}

/**
 * Returns Session DB fields when starting or advancing to a question.
 */
export function buildQuestionStartFields(
  session?: TimerSessionLike | null,
  question?: TimerQuestionLike | null,
  nowIso = new Date().toISOString()
) {
  const sessionMult = Number(session?.settings?.timerMultiplier) > 0 ? Number(session?.settings?.timerMultiplier) : 1;
  const duration = getQuestionDurationSeconds(question, sessionMult);
  return {
    isPaused: false,
    pausedAt: null,
    questionStartedAt: nowIso,
    remainingSecondsOnPause: duration,
  };
}

/**
 * Returns Session DB fields when toggling pause <-> resume on the active question.
 */
export function buildPauseToggleFields(
  session: TimerSessionLike,
  question?: TimerQuestionLike | null,
  requestedRemainingSeconds?: number,
  nowMs = Date.now()
) {
  const sessionMult = Number(session?.settings?.timerMultiplier) > 0 ? Number(session?.settings?.timerMultiplier) : 1;
  const maxDuration = getQuestionDurationSeconds(question, sessionMult);
  const nowIso = new Date(nowMs).toISOString();

  if (!session.isPaused) {
    const serverRemaining = computeRemainingSeconds(session, question, 1, nowMs);
    const frozenSeconds =
      typeof requestedRemainingSeconds === 'number' && Number.isFinite(requestedRemainingSeconds)
        ? Math.min(maxDuration, Math.max(0, Math.round(requestedRemainingSeconds)))
        : serverRemaining;

    return {
      isPaused: true,
      pausedAt: nowIso,
      remainingSecondsOnPause: frozenSeconds,
    };
  }

  const resumedRemaining =
    typeof session.remainingSecondsOnPause === 'number' && Number.isFinite(session.remainingSecondsOnPause)
      ? Math.max(0, Math.round(session.remainingSecondsOnPause))
      : maxDuration;

  return {
    isPaused: false,
    pausedAt: null,
    questionStartedAt: nowIso,
    remainingSecondsOnPause: resumedRemaining,
  };
}
