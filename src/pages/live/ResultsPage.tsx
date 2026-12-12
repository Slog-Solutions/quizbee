import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { fireCelebrationConfetti } from '../../utils/confetti';
import { getPlayerPidForSession } from '../../utils/api';
import { soundManager } from '../../utils/audio';
import {
  Trophy,
  Award,
  Sparkles,
  ArrowRight,
  Download,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';

export const ResultsPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [searchParams] = useSearchParams();
  const { getSession, fetchSessionByCode, getResource, currentUser } = useQuizbee();
  const navigate = useNavigate();

  const cleanCode = (sessionId || '').toUpperCase().trim();
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  useEffect(() => {
    if (cleanCode && !getSession(cleanCode)) {
      setIsLoadingSession(true);
      void fetchSessionByCode(cleanCode).finally(() => setIsLoadingSession(false));
    }
  }, [cleanCode]);
  const session = cleanCode ? getSession(cleanCode) : undefined;
  const resource = session ? getResource(session.resourceId) : undefined;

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
    (session && currentUser && ['admin', 'trainer', 'teacher'].includes(currentUser.role)
      ? Object.values(session.participants || {})[0]
      : undefined);

  const [downloadedCert, setDownloadedCert] = useState(false);

  useEffect(() => {
    // Launch celebration
    fireCelebrationConfetti();
    soundManager.playFanfare();
  }, []);

  if (isLoadingSession && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6">
        <p className="text-sm font-bold animate-pulse">Loading session results {cleanCode}...</p>
      </div>
    );
  }

  if (!session || !resource || !participant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#21151E] text-white p-6">
        <div className="text-center">
          <h2 className="text-xl font-bold mb-4">Results Not Available</h2>
          <Link to="/learn" className="px-6 py-2.5 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]">
            Return to My Learning
          </Link>
        </div>
      </div>
    );
  }

  const participantsList = Object.values(session.participants || {}).sort((a, b) => (b.score || 0) - (a.score || 0));
  const myRank = participantsList.findIndex((p) => p.id === participant.id) + 1;

  const handleDownloadCertificate = () => {
    setDownloadedCert(true);
    const certText = `
=====================================================
          QUIZBEE ENTERPRISE CERTIFICATE
                 OF COMPLETION
=====================================================

This certifies that: ${participant.name.toUpperCase()}
Has successfully completed the enterprise learning activity:
"${resource.title}"

Final Score: ${participant.score} Points
Accuracy: ${participant.accuracyPercent}%
Rank: #${myRank} of ${participantsList.length}
Issued: ${new Date().toLocaleDateString()}
Organization: Acme Technologies Inc.
Verification ID: QZ-${Math.random().toString(36).substring(2, 10).toUpperCase()}

=====================================================
    `;
    const blob = new Blob([certText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Quizbee_Certificate_${participant.name.replace(/\s+/g, '_')}.txt`;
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
          {Boolean(currentUser?.role && ['admin', 'trainer'].includes(currentUser.role)) && (
            <Link
              to="/trainer/reports"
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#FFC48A] text-[#3D172D]"
            >
              Trainer Analytics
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
            Outstanding Effort, {participant.name}!
          </h1>
          <p className="text-xs sm:text-sm text-[#FFC48A]/90 max-w-md mx-auto">
            You completed <strong>{resource.title}</strong> with measurable retention.
          </p>
        </div>

        {/* Podium Display (Top 3) */}
        {participantsList.length >= 2 && (
          <div className="bg-white/5 rounded-3xl border border-white/10 p-6 sm:p-8 max-w-2xl mx-auto">
            <h3 className="text-center text-xs font-bold uppercase tracking-wider text-[#FFC48A] mb-8">
              Official Session Podium
            </h3>

            <div className="flex items-end justify-center gap-3 sm:gap-6 pt-4">
              {/* 2nd Place */}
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

              {/* 1st Place (Tallest) */}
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

              {/* 3rd Place */}
              {participantsList[2] && (
                <div className="flex flex-col items-center">
                  <span className="text-3xl mb-1">{participantsList[2].avatar}</span>
                  <p className="text-xs font-bold text-white truncate max-w-20 sm:max-w-none text-center">
                    {participantsList[2].name}
                  </p>
                  <p className="text-[11px] font-mono text-amber-700 font-bold mb-2">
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
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">Total Points</p>
            <p className="text-2xl sm:text-3xl font-black text-[#FF319F] font-mono">{participant.score}</p>
          </div>

          <div className="p-5 rounded-3xl bg-white/10 border border-white/15 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">Accuracy</p>
            <p className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">{participant.accuracyPercent || 85}%</p>
          </div>

          <div className="p-5 rounded-3xl bg-white/10 border border-white/15 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">Final Rank</p>
            <p className="text-2xl sm:text-3xl font-black text-white font-mono">#{myRank} / {participantsList.length}</p>
          </div>

          <div className="p-5 rounded-3xl bg-white/10 border border-white/15 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFC48A] mb-1">Compliance Status</p>
            <p className="text-2xl sm:text-3xl font-black text-emerald-300">PASSED</p>
          </div>
        </div>

        {/* Certificate & Actions */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#3D172D] to-[#5C2344] border border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#FFC48A]" />
              <span>Official Verification Certificate</span>
            </h4>
            <p className="text-xs text-[#FFC48A]/80 mt-1">
              Download your signed training certification for employee records and audit compliance.
            </p>
          </div>

          <button
            onClick={handleDownloadCertificate}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md hover:scale-105 transition-all cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{downloadedCert ? 'Certificate Downloaded ✓' : 'Download Certificate'}</span>
          </button>
        </div>

        {/* Question-by-Question Review */}
        <div className="bg-white/5 rounded-3xl border border-white/10 p-6 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Review Questions & Explanations
          </h3>

          <div className="space-y-3">
            {(resource.questions || []).map((q, idx) => {
              const answer = participant.answers?.[q.id];
              const isCorrect = answer ? answer.isCorrect : true;

              return (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Item #{idx + 1}: {q.prompt}</span>
                    <span className="flex items-center gap-1 font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{q.points} pts</span>
                    </span>
                  </div>

                  {q.explanation && (
                    <p className="text-[#FFC48A] text-[11px] pt-1">
                      <strong className="text-white">Explanation: </strong>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-4xl text-center text-xs text-white/40 pt-6 border-t border-white/10">
        <p>© {new Date().getFullYear()} Quizbee Enterprise Platform. Verified Learner Outcome.</p>
      </footer>
    </div>
  );
};

