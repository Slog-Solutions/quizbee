import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, UserPlus, Users, Clock, Play, CheckCircle2, KeyRound } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useQuizbee } from '../../context/QuizbeeContext';
import type { AssignmentItem, ClassItem } from '../../types';

interface LearnDashboardPayload {
  classes: ClassItem[];
  assignments: AssignmentItem[];
}

export const LearnerClassesPage: React.FC = () => {
  const { addToast } = useQuizbee();
  const navigate = useNavigate();

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);

  const loadData = async () => {
    try {
      const { ok, data } = await apiRequest<LearnDashboardPayload>('/api/learn/dashboard');
      if (ok && data) {
        setClasses(data.classes || []);
        setAssignments(data.assignments || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    setJoining(true);
    try {
      const { ok, data } = await apiRequest<{ class?: ClassItem; error?: string }>(
        '/api/classes/join-by-code',
        {
          method: 'POST',
          body: JSON.stringify({ joinCode: cleaned }),
        }
      );
      if (!ok) {
        addToast({
          title: 'Could Not Join Class',
          message: data?.error || 'Check your 6-character class join code.',
          type: 'error',
        });
        return;
      }
      setJoinCode('');
      addToast({
        title: 'Class Joined!',
        message: `Enrolled in ${data?.class?.name || cleaned}`,
        type: 'success',
      });
      await loadData();
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black text-[#3D172D]">My Classes &amp; Homework</h1>
          <p className="text-xs text-[#756873] mt-1">
            Enroll with a teacher&apos;s 6-character class code and complete assigned work.
          </p>
        </div>

        <form onSubmit={handleJoinClass} className="flex items-center gap-2">
          <div className="relative">
            <KeyRound className="w-4 h-4 text-[#756873] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Class code (e.g. BIO101)"
              maxLength={10}
              className="pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-mono font-bold uppercase text-[#3D172D] focus:border-[#FF319F] focus:outline-none w-48"
            />
          </div>
          <button
            type="submit"
            disabled={joining}
            className="px-4 py-2.5 rounded-xl bg-[#FF319F] hover:bg-[#E01C86] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>{joining ? 'Joining...' : 'Join Class'}</span>
          </button>
        </form>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm font-bold text-[#756873]">Loading classes...</div>
      ) : classes.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-12 text-center space-y-2">
          <BookOpen className="w-10 h-10 text-[#FF319F] mx-auto" />
          <h2 className="font-display text-lg font-black text-[#3D172D]">No Enrolled Classes Yet</h2>
          <p className="text-xs text-[#756873]">
            Ask your teacher for a 6-character join code (like <span className="font-mono font-bold">BIO101</span>) and enter it above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {classes.map((cls) => {
            const classAssignments = assignments.filter((a) => a.classId === cls.id);
            return (
              <div
                key={cls.id}
                className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {cls.subject}
                      </span>
                      <span className="text-[11px] font-bold text-[#756873]">{cls.gradeLevel}</span>
                    </div>
                    <h2 className="font-display text-lg font-black text-[#3D172D] mt-1.5">{cls.name}</h2>
                    <p className="text-xs text-[#756873] flex items-center gap-1.5 mt-0.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>Teacher: {cls.ownerName} • {cls.roster.length} enrolled</span>
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] font-mono text-[11px] font-bold text-[#3D172D]">
                    {cls.joinCode}
                  </span>
                </div>

                <div className="pt-3 border-t border-[#F5EFF2] space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#756873]">
                    Class Assignments ({classAssignments.length})
                  </p>
                  {classAssignments.length === 0 ? (
                    <p className="text-xs text-[#756873]">No homework assigned for this class yet.</p>
                  ) : (
                    classAssignments.map((asgn) => (
                      <div
                        key={asgn.id}
                        className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#3D172D] truncate">{asgn.resourceTitle}</p>
                          <p className="text-[11px] text-[#756873] flex items-center gap-1 mt-0.5">
                            {asgn.status === 'completed' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700 font-bold">Completed ({asgn.scorePercent}%)</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5 text-amber-600" />
                                <span>Due {new Date(asgn.dueDate).toLocaleDateString()}</span>
                              </>
                            )}
                          </p>
                        </div>

                        <button
                          onClick={() => navigate(`/learn/activities/${asgn.resourceId}?assignmentId=${asgn.id}`)}
                          className="px-3.5 py-1.5 rounded-full bg-[#FF319F] hover:bg-[#E01C86] text-white text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{asgn.status === 'completed' ? 'Retry' : 'Start'}</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
