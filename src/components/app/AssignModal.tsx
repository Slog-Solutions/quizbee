import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Calendar, Radio, Users, CheckCircle2, Play, ClipboardCheck } from 'lucide-react';
import { useQuizbee } from '../../context/QuizbeeContext';
import type { Resource } from '../../types';

interface AssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  resource: Resource;
}

export const AssignModal: React.FC<AssignModalProps> = ({ isOpen, onClose, resource }) => {
  const { classes, courses, createAssignment, createSession, addToast } = useQuizbee();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'homework' | 'live'>('homework');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || 'ALL_CAMPUS');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>(() => {
    const dt = new Date(Date.now() + 3 * 86400000);
    return dt.toISOString().slice(0, 16);
  });
  const [mandatory, setMandatory] = useState<boolean>(true);
  const [passingScore, setPassingScore] = useState<number>(resource.passingScorePercent || 70);
  const [sessionMode, setSessionMode] = useState<'live_instructor' | 'async_assignment'>('live_instructor');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAssignHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        resourceId: resource.id,
        classId: selectedClassId === 'ALL_CAMPUS' ? undefined : selectedClassId,
        courseId: selectedCourseId || undefined,
        dueDate: new Date(dueDate).toISOString(),
        mandatory,
        passingScorePercent: passingScore,
      };
      const result = await createAssignment(payload);
      if (result) {
        addToast({
          title: 'Assignment Published',
          message: `Assigned "${resource.title}" to ${result.assignedCount} student(s).`,
          type: 'success',
        });
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunchSession = async () => {
    setSubmitting(true);
    try {
      const session = await createSession(resource.id, sessionMode, {
        shuffleQuestions: false,
        timerMultiplier: 1,
      });
      onClose();
      if (sessionMode === 'live_instructor') {
        navigate(`/host/${session.joinCode || session.id}`);
      } else {
        addToast({
          title: 'Practice Session Ready',
          message: `Join code: ${session.joinCode}`,
          type: 'success',
        });
        navigate('/teacher/sessions');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#21151E]/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-lg border border-[#E8DDE4] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F5EFF2] bg-[#FFF8F4] flex items-center justify-between">
          <div className="min-w-0 pr-3">
            <h2 className="font-display text-lg font-black text-[#3D172D] truncate">
              Deliver "{resource.title}"
            </h2>
            <p className="text-xs text-[#756873]">Assign as class homework or launch a live quiz room.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-[#756873] hover:bg-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 flex gap-2 border-b border-[#F5EFF2]">
          <button
            type="button"
            onClick={() => setTab('homework')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === 'homework'
                ? 'border-[#FF319F] text-[#FF319F]'
                : 'border-transparent text-[#756873] hover:text-[#3D172D]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Assign to Class</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('live')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === 'live'
                ? 'border-[#FF319F] text-[#FF319F]'
                : 'border-transparent text-[#756873] hover:text-[#3D172D]'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Launch Live Session</span>
          </button>
        </div>

        {tab === 'homework' ? (
          <form onSubmit={handleAssignHomework} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#FF319F]" />
                Target Class
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-sm bg-white focus:border-[#FF319F] focus:outline-none"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.roster.length} students • Code: {cls.joinCode})
                  </option>
                ))}
                <option value="ALL_CAMPUS">All Campus Learners</option>
              </select>
            </div>

            {courses.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                  Link to Course (Optional)
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-sm bg-white focus:border-[#FF319F] focus:outline-none"
                >
                  <option value="">Standalone class assignment</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#FF319F]" />
                  Due Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] text-sm focus:border-[#FF319F] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                  Passing Score (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] text-sm focus:border-[#FF319F] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#3D172D] cursor-pointer">
              <input
                type="checkbox"
                checked={mandatory}
                onChange={(e) => setMandatory(e.target.checked)}
                className="rounded border-[#E8DDE4] text-[#FF319F] focus:ring-[#FF319F]"
              />
              <span>Mark as mandatory graded assignment</span>
            </label>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#F5EFF2]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#E8DDE4] text-xs font-bold text-[#756873] hover:bg-[#FFF8F4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[#FF319F] hover:bg-[#E01C86] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Assigning...' : 'Assign Work'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSessionMode('live_instructor')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  sessionMode === 'live_instructor'
                    ? 'border-[#FF319F] bg-pink-50/40'
                    : 'border-[#E8DDE4] hover:border-[#3D172D]/30'
                }`}
              >
                <p className="text-xs font-black text-[#3D172D]">Live Classroom</p>
                <p className="text-[11px] text-[#756873] mt-1">
                  Teacher paces questions with real-time class leaderboard.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setSessionMode('async_assignment')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  sessionMode === 'async_assignment'
                    ? 'border-[#FF319F] bg-pink-50/40'
                    : 'border-[#E8DDE4] hover:border-[#3D172D]/30'
                }`}
              >
                <p className="text-xs font-black text-[#3D172D]">Self-Paced Code</p>
                <p className="text-[11px] text-[#756873] mt-1">
                  Generate a join code students can complete anytime.
                </p>
              </button>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#F5EFF2]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#E8DDE4] text-xs font-bold text-[#756873] hover:bg-[#FFF8F4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLaunchSession}
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[#3D172D] hover:bg-[#2A0E1F] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Play className="w-4 h-4" />
                <span>{submitting ? 'Starting...' : sessionMode === 'live_instructor' ? 'Open Host Control Room' : 'Create Session Code'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
