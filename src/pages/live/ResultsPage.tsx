import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import type { Resource } from '../../types';
import { fireCelebrationConfetti } from '../../utils/confetti';
import { getPlayerPidForSession, apiRequest } from '../../utils/api';
import { soundManager } from '../../utils/audio';
import {
  Award,
  Sparkles,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';

export const ResultsPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [searchParams] = useSearchParams();
  const { getSession, fetchSessionByCode, getResource, currentUser } = useQuizbee();

  const cleanCode = (sessionId || '').toUpperCase().trim();
  const [isLoadingSession, setIsLoadingSession] = useState(false);

  const session = cleanCode ? getSession(cleanCode) : undefined;
  const resource: Resource | undefined =
    (session as any)?.resource || (session ? getResource(session.resourceId) : undefined);

  useEffect(() => {
    if (cleanCode && (!session || !resource)) {
      setIsLoadingSession(true);
      void fetchSessionByCode(cleanCode).finally(() => setIsLoadingSession(false));
    }
  }, [cleanCode]);

  const storedPid = cleanCode ? getPlayerPidForSession(cleanCode) : null;
  const queryPid = searchParams.get('pid');
  const userMatchedPid =
    session && currentUser?.id
      ? Object.values(session.participants || {}).find((p) => p.userId === currentUser.id)?.id
      : undefined;
  const participantId =
    (storedPid && session?.participants?.[storedPid] ? storedPid : null) ||
    userMatchedPid ||
    (queryPid && session?.participants?.[queryPid] ? queryPid : null) ||
    '';
  const participant =
    (participantId && session?.participants?.[participantId]) ||
    (session && currentUser && ['admin', 'teacher'].includes(currentUser.role)
      ? Object.values(session.participants || {})[0]
      : undefined) ||
    (session ? Object.values(session.participants || {})[0] : undefined);

  const [downloadedCert, setDownloadedCert] = useState(false);
  const [aiTipsByQid, setAiTipsByQid] = useState<
    Record<string, { headline: string; guidance: string; steps: string[] }>
  >({});
  const [loadingTipQid, setLoadingTipQid] = useState<string | null>(null);

  const handleAskAiTutor = async (qId: string, prompt: string, explanation?: string) => {
    setLoadingTipQid(qId);
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        coach?: { headline: string; guidance: string; steps: string[] };
      }>('/api/ai/study-coach', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'explain_mistake',
          topic: activityTitle,
          questionPrompt: prompt,
          explanation,
        }),
      });
      if (ok && data?.coach) {
        setAiTipsByQid((prev) => ({ ...prev, [qId]: data.coach! }));
      }
    } finally {
      setLoadingTipQid(null);
    }
  };

  useEffect(() => {
    const cleanup = fireCelebrationConfetti();
    soundManager.playFanfare();
    return cleanup;
  }, []);

  if (isLoadingSession && (!session || !resource)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold animate-pulse">Loading session results {cleanCode}...</p>
        </div>
      </div>
    );
  }

  if (!session || !participant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6">
        <div className="text-center space-y-4">
          <h2 className="text-xl font-bold">Results Not Available</h2>
          <p className="text-xs text-white/70">
            Could not locate your session scorecard for code {cleanCode || 'N/A'}.
          </p>
          <Link
            to="/learn"
            className="inline-block px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]"
          >
            Return to My Learning
          </Link>
        </div>
      </div>
    );
  }

  const participantsList = Object.values(session.participants || {}).sort(
    (a, b) => (b?.score || 0) - (a?.score || 0)
  );
  const myRank = Math.max(1, participantsList.findIndex((p) => p.id === participant.id) + 1);
  const activityTitle = resource?.title || session.resourceTitle || 'Quizbee Activity';
  const questions = resource?.questions || [];
  const participantAnswers = participant.answers || {};
  const totalItems = questions.length || Object.keys(participantAnswers).length || 0;
  const correctCount = Object.values(participantAnswers).filter((a) => a?.isCorrect).length;
  const manualPendingCount = Object.values(participantAnswers).filter(
    (a) => a?.needsManualGrading
  ).length;
  const incorrectCount = Object.values(participantAnswers).filter(
    (a) => a && !a.isCorrect && !a.needsManualGrading
  ).length;

  const handleDownloadCertificate = () => {
    setDownloadedCert(true);
    const certText = `
=====================================================
          QUIZBEE ACADEMIC COMPLETION SUMMARY
                 VERIFIED RECORD
=====================================================

Student: ${(participant.name || 'Learner').toUpperCase()}
Has completed the learning activity:
"${activityTitle}"

Final Score: ${participant.score || 0} Points
Accuracy: ${participant.accuracyPercent ?? 0}%
Rank: #${myRank} of ${participantsList.length || 1}
Issued: ${new Date().toLocaleDateString()}
Institution: ${currentUser?.organizationName || 'Quizbee Campus'}
Verification ID: QZ-${Math.random().toString(36).substring(2, 10).toUpperCase()}

=====================================================
    `;
    const blob = new Blob([certText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Quizbee_Summary_${(participant.name || 'Learner').replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#21151E] text-white p-4 sm:p-8 flex flex-col items-center justify-between">
      {/* Top Header */}
      <header className="w-full max-w-4xl flex items-center justify-between pb-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🐝</span>
          <span className="font-extrabold text-base tracking-tight text-white">
            Quiz<span className="text-[#FF319F]">bee</span> Results
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/learn"
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 text-white"
          >
            Learner Portal
          </Link>
          {Boolean(currentUser?.role && ['admin', 'teacher'].includes(currentUser.role)) && (
            <Link
              to="/teacher/reports"
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#FFC48A] text-[#3D172D]"
            >
              Teacher Reports
            </Link>
          )}
        </div>
      </header>

      {/* Main Results Showcase */}
      <main className="max-w-4xl w-full py-8 space-y-10 animate-in zoom-in-95">
        {/* Title & Celebration */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF319F]/20 text-[#FFC48A] text-xs font-bold uppercase tracking-wider border border-[#FF319F]/30">
            <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
            <span>Activity Completed</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Great Effort, {participant.name}!
          </h1>
          <p className="text-xs sm:text-sm text-[#FFC48A]/90 max-w-md mx-auto">
            You completed <strong>{activityTitle}</strong>.
          </p>
        </div>

        {/* Podium Display (when 2+ players joined) */}
        {participantsList.length >= 2 && (
          <div className="bg-white/5 rounded-3xl border border-white/10 p-6 sm:p-8 max-w-2xl mx-auto">
            <h3 className="text-center text-xs font-bold uppercase tracking-wider text-[#FFC48A] mb-8">
              Session Podium
            </h3>

            <div className="flex items-end justify-center gap-3 sm:gap-6 pt-4">
              {participantsList[1] && (
                <div className="flex flex-col items-center">
                  <span className="text-3xl mb-1">{participantsList[1].avatar}</span>
                  <p className="text-xs font-bold text-white truncate max-w-20 sm:max-w-none text-center">
                    {participantsList[1].name}
                  </p>
                  <p className="text-[11px] font-mono text-slate-300 font-bold mb-2">
                    {participantsList[1].score} pts
                  </p>
                  <div className="w-20 sm:w-28 h-24 rounded-t-2xl bg-gradient-to-t from-slate-700 to-slate-500 flex flex-col items-center justify-center font-black text-xl text-white shadow-lg">
                    2nd
                  </div>
                </div>
              )}

              {participantsList[0] && (
                <div className="flex flex-col items-center">
                  <div className="text-2xl mb-0.5 animate-bounce">👑</div>
                  <span className="text-4xl mb-1">{participantsList[0].avatar}</span>
                  <p className="text-xs font-bold text-[#FFC48A] truncate max-w-24 sm:max-w-none text-center">
                    {participantsList[0].name}
                  </p>
                  <p className="text-xs font-mono text-[#FF319F] font-extrabold mb-2">
                    {participantsList[0].score} pts
                  </p>
                  <div className="w-24 sm:w-32 h-36 rounded-t-2xl bg-gradient-to-t from-amber-600 via-amber-500 to-amber-300 flex flex-col items-center justify-center font-black text-2xl text-black shadow-xl">
                    1st
                  </div>
                </div>
              )}

              {participantsList[2] && (
                <div className="flex flex-col items-center">
                  <span className="text-3xl mb-1">{participantsList[2].avatar}</span>
                  <p className="text-xs font-bold text-white truncate max-w-20 sm:max-w-none text-center">
                    {participantsList[2].name}
                  </p>
                  <p className="text-[11px] font-mono text-amber-300 font-bold mb-2">
                    {participantsList[2].score} pts
                  </p>
                  <div className="w-20 sm:w-28 h-18 rounded-t-2xl bg-gradient-to-t from-amber-900 to-amber-700 flex flex-col items-center justify-center font-black text-lg text-white shadow-md">
                    3rd
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Personal Scorecard Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-3xl bg-white/10 border border-white/15 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">
              Correct Answers
            </p>
            <p
              data-testid="results-correct-count"
              className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono"
            >
              {correctCount} / {totalItems}
            </p>
            <p className="text-[10px] text-white/60 mt-0.5">
              {manualPendingCount > 0
                ? `${manualPendingCount} awaiting review`
                : `${incorrectCount} incorrect`}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white/10 border border-white/15 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">
              Total Score
            </p>
            <p
              data-testid="results-total-score"
              className="text-2xl sm:text-3xl font-black text-[#FF319F] font-mono"
            >
              {participant.score || 0} pts
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white/10 border border-white/15 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">
              Accuracy
            </p>
            <p className="text-2xl sm:text-3xl font-black text-white font-mono">
              {participant.accuracyPercent ?? 0}%
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white/10 border border-white/15 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">
              Session Rank
            </p>
            <p className="text-2xl sm:text-3xl font-black text-white font-mono">
              #{myRank} / {participantsList.length || 1}
            </p>
          </div>
        </div>

        {/* Summary Download & Back Actions */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#3D172D] to-[#5C2344] border border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#FFC48A]" />
              <span>Completion Record</span>
            </h4>
            <p className="text-xs text-[#FFC48A]/80 mt-1">
              Download your verified score record for personal study tracking or class portfolios.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleDownloadCertificate}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md hover:scale-105 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{downloadedCert ? 'Summary Downloaded ✓' : 'Download Summary'}</span>
            </button>
            <Link
              to="/learn"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-bold text-white bg-white/15 hover:bg-white/25 transition-all"
            >
              <span>Back to Learning Home</span>
            </Link>
          </div>
        </div>

        {/* Question-by-Question Review */}
        {questions.length > 0 && (
          <div className="bg-white/5 rounded-3xl border border-white/10 p-6 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Question Review ({questions.length})
            </h3>

            <div className="space-y-3">
              {questions.map((q, idx) => {
                const answer = participantAnswers[q.id];
                const isManual = Boolean(answer?.needsManualGrading);
                const isCorrect = answer ? Boolean(answer.isCorrect) : false;

                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-white">
                        Item #{idx + 1}: {q.prompt}
                      </span>

                      {answer ? (
                        isManual ? (
                          <span className="flex items-center gap-1 font-bold text-amber-300">
                            <Clock className="w-4 h-4" />
                            <span>Pending Teacher Review</span>
                          </span>
                        ) : isCorrect ? (
                          <span className="flex items-center gap-1 font-bold text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>+{answer.pointsEarned || q.points || 0} pts</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 font-bold text-rose-400">
                            <XCircle className="w-4 h-4" />
                            <span>0 pts</span>
                          </span>
                        )
                      ) : (
                        <span className="text-white/60 font-semibold">{q.points || 0} pts</span>
                      )}
                    </div>

                    {q.explanation && (
                      <p className="text-[#FFC48A] text-[11px] pt-1">
                        <strong className="text-white">Explanation: </strong>
                        {q.explanation}
                      </p>
                    )}

                    {currentUser && (
                      <div className="pt-1.5">
                        {!aiTipsByQid[q.id] ? (
                          <button
                            type="button"
                            disabled={loadingTipQid === q.id}
                            onClick={() => void handleAskAiTutor(q.id, q.prompt, q.explanation)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#FF319F]/20 hover:bg-[#FF319F]/30 text-[#FFC48A] cursor-pointer disabled:opacity-50"
                          >
                            <Sparkles className="w-3 h-3 text-[#FF319F]" />
                            <span>{loadingTipQid === q.id ? 'Thinking...' : 'Ask AI Study Tutor'}</span>
                          </button>
                        ) : (
                          <div className="mt-2 p-3 rounded-xl bg-white/10 border border-white/15 space-y-1 text-[11px]">
                            <p className="font-bold text-[#FFC48A] flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-[#FF319F]" />
                              <span>{aiTipsByQid[q.id].headline}</span>
                            </p>
                            <p className="text-white/90">{aiTipsByQid[q.id].guidance}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <footer className="w-full max-w-4xl text-center text-xs text-white/40 pt-6 border-t border-white/10">
        <p>© {new Date().getFullYear()} Quizbee School &amp; College Learning. Verified Outcome.</p>
      </footer>
    </div>
  );
};
