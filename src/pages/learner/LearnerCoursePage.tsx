import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, Play, Clock } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import type { Course } from '../../types';

export const LearnerCoursePage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ courses?: Course[] }>('/api/learn/dashboard')
      .then((res) => {
        if (res.ok && res.data?.courses) {
          const found = res.data.courses.find((c) => c.id === courseId) || null;
          setCourse(found);
        }
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  if (loading) {
    return <div className="p-12 text-center text-sm font-bold text-[#756873]">Loading course syllabus...</div>;
  }

  if (!course) {
    return (
      <div className="p-12 text-center space-y-4">
        <p className="text-lg font-bold text-[#3D172D]">Course not found</p>
        <Link to="/learn" className="px-6 py-2 rounded-full text-xs font-bold bg-[#FF319F] text-white">
          Back to Learning Home
        </Link>
      </div>
    );
  }

  const modules = [...(course.modules || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  const progressMap = new Map((course.moduleProgress || []).map((p) => [p.moduleId, p]));
  const pct = course.progressPercent ?? 0;

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link to="/learn" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
          {pct}% Course Mastery
        </span>
      </div>

      {/* Course Header Card */}
      <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 sm:p-8 shadow-xs space-y-4">
        <div className="space-y-1.5">
          <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase bg-[#FFF8F4] text-[#FF319F] border border-[#FFC48A]">
            {modules.length} Module Course • {course.ownerName || 'Faculty'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#3D172D]">{course.title}</h1>
          <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">{course.description}</p>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs font-bold text-[#3D172D]">
            <span>Progress</span>
            <span>
              {course.completedModules ?? 0} of {modules.length} modules passed
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#F5EFF2] overflow-hidden">
            <div
              className="h-full bg-[#FF319F] rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Sequential Module Pathway */}
      <div className="space-y-4">
        <h2 className="text-base font-extrabold text-[#3D172D] uppercase tracking-wider">
          Sequential Learning Modules
        </h2>

        <div className="space-y-3">
          {modules.map((mod, idx) => {
            const prog = progressMap.get(mod.id);
            const isCompleted = Boolean(prog?.completed);
            const isUnlocked = prog ? prog.unlocked : idx === 0;
            const bestScore = prog?.bestScore ?? 0;

            return (
              <div
                key={mod.id}
                className={`p-6 rounded-3xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isCompleted
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : isUnlocked
                    ? 'bg-white border-2 border-[#FF319F] shadow-md'
                    : 'bg-[#F5EFF2]/70 border-[#E8DDE4] opacity-80'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-500 text-white'
                        : isUnlocked
                        ? 'bg-[#FF319F] text-white'
                        : 'bg-[#E8DDE4] text-[#756873]'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#3D172D]">{mod.title}</h3>
                      {isCompleted && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Passed ({bestScore}%)
                        </span>
                      )}
                      {!isCompleted && prog?.attempted && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          Best Attempt: {bestScore}%
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#756873] flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#FF319F]" />
                      <span>
                        {mod.estimatedMinutes} mins • Minimum {mod.minScoreToUnlock ?? 70}% required to unlock next module
                      </span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isUnlocked ? (
                    <button
                      onClick={() =>
                        navigate(
                          mod.resourceType === 'flashcards'
                            ? `/learn/flashcards/${mod.resourceId}`
                            : `/learn/activities/${mod.resourceId}`
                        )
                      }
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
                        isCompleted
                          ? 'bg-[#F5EFF2] hover:bg-[#E8DDE4] text-[#3D172D]'
                          : 'bg-[#FF319F] hover:bg-[#E01C86] text-white shadow-sm'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isCompleted ? 'Review Module' : 'Start Module'}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-[#756873] bg-[#E8DDE4]/70">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Locked</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
