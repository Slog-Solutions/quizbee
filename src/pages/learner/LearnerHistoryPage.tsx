import React, { useEffect, useState } from 'react';
import { Award, Download, CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import type { AssignmentItem, AttemptItem } from '../../types';

export const LearnerHistoryPage: React.FC = () => {
  const { currentUser, addToast } = useQuizbee();
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ attempts?: AttemptItem[]; assignments?: AssignmentItem[] }>('/api/learn/dashboard')
      .then((res) => {
        if (res.ok && res.data) {
          setAttempts(res.data.attempts || []);
          setAssignments(res.data.assignments || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const completedAssignments = assignments.filter((a) => a.status === 'completed');
  const avgAccuracy = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + (a.accuracyPercent || 0), 0) / attempts.length)
    : completedAssignments.length
    ? Math.round(
        completedAssignments.reduce((sum, a) => sum + (a.scorePercent || 0), 0) /
          completedAssignments.length
      )
    : 0;

  const handleDownloadSummary = (item: { title: string; score: number; accuracy: number; date: string; id: string }) => {
    const content = [
      'QUIZBEE ACADEMIC COMPLETION SUMMARY',
      '',
      `Student: ${currentUser?.name || 'Learner'}`,
      `Institution: ${currentUser?.organizationName || 'Campus'}`,
      `Activity: ${item.title}`,
      `Score: ${item.score} pts (${item.accuracy}% accuracy)`,
      `Date: ${new Date(item.date).toLocaleString()}`,
      `Record ID: ${item.id}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Quizbee_Record_${item.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);

    addToast({
      title: 'Summary Downloaded',
      message: `Saved completion record for "${item.title}".`,
      type: 'success',
    });
  };

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] flex items-center justify-center">
            <Award className="w-6 h-6 text-[#FF319F]" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#3D172D]">Academic History &amp; Grades</h1>
            <p className="text-xs text-[#756873]">
              {currentUser?.name} • {currentUser?.organizationName || 'Quizbee Campus'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] text-center">
            <p className="text-[10px] font-bold uppercase text-[#756873]">Attempts</p>
            <p className="text-lg font-black text-[#3D172D] font-mono">{attempts.length}</p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
            <p className="text-[10px] font-bold uppercase text-emerald-700">Avg Accuracy</p>
            <p className="text-lg font-black text-emerald-800 font-mono">{avgAccuracy}%</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm font-bold text-[#756873]">Loading grade history...</div>
      ) : attempts.length === 0 && completedAssignments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-12 text-center space-y-2">
          <ClipboardCheck className="w-10 h-10 text-[#FF319F] mx-auto" />
          <h2 className="font-display text-lg font-black text-[#3D172D]">No Graded Attempts Yet</h2>
          <p className="text-xs text-[#756873]">
            Complete a quiz, course module, or class assignment to see your verified scores here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {attempts.map((att) => (
            <div
              key={att.id}
              className="bg-white rounded-3xl border border-[#E8DDE4] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{att.needsManualGrading ? 'Pending Teacher Review' : 'Graded'}</span>
                  </span>
                  <span className="text-xs font-bold text-[#FF319F]">{att.accuracyPercent}% Accuracy</span>
                </div>
                <h3 className="text-sm font-extrabold text-[#3D172D]">
                  {att.resourceTitle || att.resourceId}
                </h3>
                <p className="text-xs text-[#756873]">
                  Score: <strong>{att.score} pts</strong> •{' '}
                  {att.completedAt
                    ? new Date(att.completedAt).toLocaleDateString()
                    : att.createdAt
                    ? new Date(att.createdAt).toLocaleDateString()
                    : 'Recent'}
                </p>
              </div>

              <button
                onClick={() =>
                  handleDownloadSummary({
                    id: att.id,
                    title: att.resourceTitle || att.resourceId,
                    score: att.score,
                    accuracy: att.accuracyPercent,
                    date: att.completedAt || att.createdAt || new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#F5EFF2] hover:bg-[#E8DDE4] text-[#3D172D] shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>Download Summary</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
