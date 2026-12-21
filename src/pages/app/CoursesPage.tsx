import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { useQueryClient } from '../../hooks/queries/useQuizbeeQueries';
import { apiRequest } from '../../utils/api';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { Course } from '../../types';
import {
  GraduationCap,
  Plus,
  ArrowRight,
  Clock,
  Layers,
  Users2,
  CheckCircle,
  Lock,
  Sparkles,
} from 'lucide-react';

export const CoursesPage: React.FC = () => {
  const { courses, addCourse, resources, classes, currentUser, addToast, subscription, isPlanExhausted } = useQuizbee();
  const canUseAi = usePermission('ai.generate');
  const canManageCourses = usePermission('course.manage');
  const allowAiCourseBuilder = Boolean(
    !subscription || subscription.features?.allowAiCourseBuilder
  );
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isAiBuilding, setIsAiBuilding] = useState(false);
  const [aiCourseTopic, setAiCourseTopic] = useState('');
  const [aiModuleCount, setAiModuleCount] = useState(3);
  const [aiDifficulty, setAiDifficulty] = useState('intermediate');
  const [aiClassId, setAiClassId] = useState('');
  const [aiSubmitting, setAiSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !currentUser) return;

    const newCourse = await addCourse({
      title: title.trim(),
      description: description.trim() || 'Academic course curriculum track.',
      coverImage: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80',
      organizationId: currentUser.organizationId,
      status: 'draft',
      modules: [
        {
          id: 'mod_init',
          title: 'Module 1: Orientation & Core Fundamentals',
          resourceId: resources[0]?.id || 'res_bio_quiz',
          resourceType: resources[0]?.type || 'quiz',
          order: 1,
          minScoreToUnlock: 80,
          estimatedMinutes: 15,
        },
      ],
    });

    setIsCreating(false);
    if (newCourse) {
      navigate(`/teacher/courses/${newCourse.id}`);
    }
  };

  const handleAiBuildCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiCourseTopic.trim()) return;
    setAiSubmitting(true);
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        error?: string;
        course?: Course;
        createdResources?: unknown[];
      }>('/api/ai/automate-course', {
        method: 'POST',
        body: JSON.stringify({
          topic: aiCourseTopic.trim(),
          moduleCount: aiModuleCount,
          difficulty: aiDifficulty,
          classId: aiClassId || undefined,
          publishImmediately: true,
        }),
      });
      if (!ok || !data?.course) {
        addToast({
          title: 'Course Automation Failed',
          message: data?.error || 'Verify course-management & AI permissions.',
          type: 'error',
        });
        return;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['courses'] }),
        queryClient.invalidateQueries({ queryKey: ['resources'] }),
      ]);
      addToast({
        title: 'AI Course Created!',
        message: `Generated "${data.course.title}" with ${data.course.modules.length} module(s).`,
        type: 'success',
      });
      setIsAiBuilding(false);
      navigate(`/teacher/courses/${data.course.id}`);
    } finally {
      setAiSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      {/* Workspace Sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title="Course Learning Pathways"
          subtitle="Sequential multi-module curricula with prerequisite score unlocking and mastery gates."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {(!canManageCourses || isPlanExhausted) && (
              <div className="p-5 rounded-3xl bg-rose-50 border-2 border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-black text-rose-950">
                      {isPlanExhausted
                        ? 'Plan Limit Exhausted — Course Creation Locked'
                        : `Course Builder Locked on ${subscription?.planName || 'Current'} Plan`}
                    </h3>
                    <p className="text-xs text-rose-800 mt-0.5">
                      {isPlanExhausted
                        ? 'Buy or renew a plan to restore access to courses and assessments.'
                        : 'Upgrade to Standard (₹2,499) or Pro (₹4,999) to unlock multi-module course creation.'}
                    </p>
                  </div>
                </div>
                <Link
                  to="/teacher/billing"
                  className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shrink-0 text-center"
                >
                  {isPlanExhausted ? 'Buy Plan Again' : 'Upgrade Plan'}
                </Link>
              </div>
            )}

            {/* Header & Create Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#3D172D]">Organization Pathways</h2>
                <p className="text-xs text-[#756873]">
                  Combine existing quizzes, microlearning modules, and simulations into certified tracks.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canUseAi && canManageCourses && allowAiCourseBuilder && !isPlanExhausted && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAiBuilding(true);
                      setIsCreating(false);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-white bg-[#3D172D] hover:bg-[#561D3E] shadow-sm hover:scale-105 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#FF319F]" />
                    <span>Auto-Build Course with AI</span>
                  </button>
                )}

                {canManageCourses && !isPlanExhausted && (
                  <button
                    onClick={() => {
                      setIsCreating(true);
                      setIsAiBuilding(false);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm hover:scale-105 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#3D172D]" />
                    <span>Create Learning Track</span>
                  </button>
                )}
              </div>
            </div>

            {/* AI Course Builder Form */}
            {isAiBuilding && (
              <div className="bg-white rounded-3xl border-2 border-[#3D172D] p-6 shadow-xl space-y-4 animate-in fade-in">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF319F]" />
                  <h3 className="text-sm font-extrabold text-[#3D172D] uppercase tracking-wider">
                    AI Multi-Module Course Automator
                  </h3>
                </div>
                <p className="text-xs text-[#756873]">
                  Enter a subject or syllabus topic and Quizbee automatically builds lessons, flashcard decks, quizzes, and sequential mastery thresholds.
                </p>
                <form onSubmit={handleAiBuildCourse} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Course Topic / Syllabus</label>
                    <input
                      type="text"
                      value={aiCourseTopic}
                      onChange={(e) => setAiCourseTopic(e.target.value)}
                      placeholder="e.g. Introduction to Cellular Biology & Genetics"
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#3D172D] mb-1">Modules</label>
                      <select
                        value={aiModuleCount}
                        onChange={(e) => setAiModuleCount(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                      >
                        <option value={2}>2 Modules</option>
                        <option value={3}>3 Modules</option>
                        <option value={4}>4 Modules</option>
                        <option value={5}>5 Modules</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#3D172D] mb-1">Difficulty</label>
                      <select
                        value={aiDifficulty}
                        onChange={(e) => setAiDifficulty(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                      >
                        <option value="foundational">Foundational</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#3D172D] mb-1">Link to Class (Optional)</label>
                      <select
                        value={aiClassId}
                        onChange={(e) => setAiClassId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                      >
                        <option value="">All Campus / Open</option>
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAiBuilding(false)}
                      className="px-4 py-2 rounded-full text-xs font-bold text-[#756873] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={aiSubmitting}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{aiSubmitting ? 'Building Course...' : 'Generate Complete Course'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Create Modal / Form */}
            {isCreating && (
              <div className="bg-white rounded-3xl border border-[#FF319F] p-6 shadow-xl space-y-4 animate-in fade-in">
                <h3 className="text-sm font-extrabold text-[#3D172D] uppercase tracking-wider">
                  New Learning Pathway
                </h3>
                <form onSubmit={handleCreateCourse} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Track Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. AP Biology: Cellular Energetics Pathway"
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the track objectives and target competencies..."
                      rows={2}
                      className="w-full px-4 py-2 rounded-xl border border-[#E8DDE4] text-xs font-medium"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="px-4 py-2 rounded-full text-xs font-bold text-[#756873]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F]"
                    >
                      Save & Configure Modules →
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Course Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs hover:shadow-md hover:border-[#FF319F]/50 transition-all overflow-hidden flex flex-col justify-between group"
                >
                  <div className="relative h-44 bg-[#3D172D] overflow-hidden">
                    <img
                      src={course.coverImage}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white text-[#3D172D] flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-[#FF319F]" />
                        <span>{course.modules.length} Modules</span>
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                        {course.title}
                      </h3>
                      <p className="text-xs text-[#756873] mt-1 line-clamp-2">
                        {course.description}
                      </p>
                    </div>

                    {/* Modules Checklist */}
                    <div className="space-y-1.5 pt-2 border-t border-[#F5EFF2]">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#756873]">
                        Curriculum Syllabus:
                      </p>
                      {course.modules.map((mod, idx) => (
                        <div key={mod.id} className="flex items-center justify-between text-xs text-[#21151E]">
                          <span className="flex items-center gap-2 truncate">
                            <span className="w-4 h-4 rounded-full bg-[#F5EFF2] text-[10px] font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="truncate">{mod.title}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-[#756873] shrink-0">
                            Min {mod.minScoreToUnlock}%
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#F5EFF2] flex items-center justify-between">
                      <span className="text-[11px] text-[#756873] capitalize">
                        Status: {course.status}
                      </span>
                      <Link
                        to={`/teacher/courses/${course.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all"
                      >
                        <span>Manage Syllabus</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

