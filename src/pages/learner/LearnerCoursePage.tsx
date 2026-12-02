import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../../components/common/Logo';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Play,
  Clock,
  Award,
  HelpCircle,
} from 'lucide-react';

export const LearnerCoursePage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { getCourse, courses } = useQuizbee();
  const navigate = useNavigate();

  const course = getCourse(courseId || '') || courses[0];

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6 text-center">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDE4]">
          <h2 className="text-xl font-bold mb-2">Course Not Found</h2>
          <Link to="/learn" className="px-6 py-2 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]">
            Back to Learning Portal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between">
      <header className="h-16 bg-white border-b border-[#E8DDE4] px-4 sm:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link to="/learn" className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Logo size="sm" />
        </div>
        <Link to="/learn/history" className="text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          My Transcript
        </Link>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-8 space-y-8">
        {/* Course Banner */}
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/15 text-[#FF319F]">
              Official Certification Pathway
            </span>
            <span className="text-xs font-bold text-emerald-700">Module 2 Unlocked</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#3D172D]">{course.title}</h1>
          <p className="text-xs sm:text-sm text-[#756873] leading-relaxed">{course.description}</p>

          <div className="pt-2">
            <div className="flex justify-between text-xs font-bold text-[#3D172D] mb-1.5">
              <span>Pathway Completion: 66%</span>
              <span className="text-[#FF319F]">2 of 3 Modules Passed</span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#F5EFF2] overflow-hidden">
              <div className="w-2/3 h-full bg-[#FF319F] rounded-full" />
            </div>
          </div>
        </div>

        {/* Sequential Modules Timeline */}
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold text-[#3D172D] uppercase tracking-wider">
            Curriculum Modules & Gates
          </h2>

          <div className="space-y-4">
            {course.modules.map((mod, idx) => {
              const isCompleted = idx === 0;
              const isCurrent = idx === 1;
              const isLocked = idx > 1;

              return (
                <div
                  key={mod.id}
                  className={`p-6 rounded-3xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isCompleted
                      ? 'bg-white border-emerald-300'
                      : isCurrent
                      ? 'bg-white border-[#FF319F] ring-2 ring-[#FF319F]/20 shadow-md'
                      : 'bg-[#F5EFF2]/60 border-[#E8DDE4] opacity-75'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-4 flex-1">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-[#FF319F] text-[#3D172D]'
                          : 'bg-[#E8DDE4] text-[#756873]'
                      }`}
                    >
                      {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : isLocked ? <Lock className="w-4 h-4" /> : idx + 1}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F5EFF2] text-[#756873]">
                          Step {idx + 1}
                        </span>
                        {isCompleted && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            Passed with 95%
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[#3D172D]">{mod.title}</h3>
                      <p className="text-xs text-[#756873] flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#FF319F]" />
                        <span>{mod.estimatedMinutes} mins • Minimum pass requirement: {mod.minScoreToUnlock}%</span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isCompleted ? (
                      <button
                        onClick={() => navigate(`/learn/activities/${mod.resourceId}`)}
                        className="px-4 py-2 rounded-full text-xs font-bold bg-[#F5EFF2] hover:bg-[#E8DDE4] text-[#3D172D] cursor-pointer"
                      >
                        Review Module
                      </button>
                    ) : isCurrent ? (
                      <button
                        onClick={() => navigate(`/learn/activities/${mod.resourceId}`)}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/20 hover:scale-105 transition-all cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Start Module</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-[#756873] bg-[#E8DDE4]/60">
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
      </main>

      <footer className="p-6 text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Enterprise Learning Track</p>
      </footer>
    </div>
  );
};

