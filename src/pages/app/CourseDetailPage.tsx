import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { useQueryClient } from '../../hooks/queries/useQuizbeeQueries';
import { apiRequest } from '../../utils/api';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { CourseModule, type OrgSubscription, type Resource } from '../../types';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Lock,
  CheckCircle,
  HelpCircle,
  Clock,
  Layers,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export const CourseDetailPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const {
    getCourse,
    updateCourse,
    resources,
    addToast,
    isPlanExhausted,
    refreshAuthSession,
    updateSubscriptionState,
  } = useQuizbee();
  const canUseAi = usePermission('ai.generate');
  const canCreate = usePermission('content.create');
  const canManageCourses = usePermission('course.manage');
  const queryClient = useQueryClient();
  const course = getCourse(courseId || '');

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [selectedResourceId, setSelectedResourceId] = useState<string>(resources[0]?.id || '');
  const [minScore, setMinScore] = useState<number>(80);
  const [aiModTopic, setAiModTopic] = useState('');
  const [aiModType, setAiModType] = useState<'quiz' | 'lesson' | 'flashcards'>('quiz');
  const [aiModLoading, setAiModLoading] = useState(false);

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6 text-center">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDE4] max-w-md">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto mb-3" />
          <h2 className="text-xl font-bold text-[#3D172D] mb-2">Pathway Not Found</h2>
          <Link to="/teacher/courses" className="px-6 py-2 rounded-full text-xs font-bold bg-[#FF319F] text-[#3D172D]">
            Back to Pathways
          </Link>
        </div>
      </div>
    );
  }

  const handleAddModule = () => {
    const res = resources.find((r) => r.id === selectedResourceId);
    if (!res) return;

    const newModule: CourseModule = {
      id: 'mod_' + Math.random().toString(36).substring(2, 9),
      title: `Module ${course.modules.length + 1}: ${res.title}`,
      resourceId: res.id,
      resourceType: res.type,
      order: course.modules.length + 1,
      minScoreToUnlock: minScore,
      estimatedMinutes: res.estimatedMinutes,
    };

    updateCourse(course.id, {
      modules: [...course.modules, newModule],
    });

    addToast({
      type: 'success',
      title: 'Module Added to Syllabus',
      message: newModule.title,
    });
  };

  const handleRemoveModule = (modId: string) => {
    updateCourse(course.id, {
      modules: course.modules.filter((m) => m.id !== modId),
    });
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
          title={course.title}
          subtitle="Configure progressive learning gates and prerequisite score unlocks."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-5xl mx-auto space-y-8">
            {/* Header Navigation */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Link
                  to="/teacher/courses"
                  className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FF319F]/20 text-[#3D172D]">
                    Curriculum Builder
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black text-[#3D172D] mt-1">
                    {course.title}
                  </h1>
                </div>
              </div>

              <Link
                to={`/learn/courses/${course.id}`}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all"
              >
                <span>Preview as Learner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Modules Sequence */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-[#F5EFF2] pb-4">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D]">
                    Syllabus Milestones ({course.modules.length})
                  </h3>
                  <p className="text-xs text-[#756873]">
                    Learners must achieve the required passing score on each step to unlock the subsequent module.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {course.modules.map((mod, idx) => (
                  <div
                    key={mod.id}
                    className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#3D172D] text-white text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#3D172D] truncate">
                          {mod.title}
                        </h4>
                        <div className="flex items-center gap-3 text-[11px] text-[#756873] mt-0.5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#FF319F]" />
                            {mod.estimatedMinutes} mins
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 font-semibold text-emerald-700">
                            <Lock className="w-3 h-3" /> Requires {mod.minScoreToUnlock}% score to unlock next
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRemoveModule(mod.id)}
                      className="p-2 text-[#756873] hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Remove from track"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add New Module Form */}
              <div className="pt-6 border-t border-[#F5EFF2] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#3D172D]">
                  Add Step from Content Library
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-[#756873] mb-1">Select Activity</label>
                    <select
                      value={selectedResourceId}
                      onChange={(e) => setSelectedResourceId(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-white text-[#21151E]"
                    >
                      {resources.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.type.toUpperCase()}: {r.title} ({r.estimatedMinutes}m)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#756873] mb-1">
                      Min Unlock Score: {minScore}%
                    </label>
                    <input
                      type="range"
                      min="50"
                      max="100"
                      step="5"
                      value={minScore}
                      onChange={(e) => setMinScore(Number(e.target.value))}
                      className="w-full accent-[#FF319F]"
                    />
                  </div>
                </div>

                <button
                  onClick={handleAddModule}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Insert into Syllabus</span>
                </button>
              </div>

              {canUseAi && canCreate && canManageCourses && !isPlanExhausted && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!aiModTopic.trim()) return;
                    setAiModLoading(true);
                    try {
                      const { ok, status, data } = await apiRequest<{
                        success?: boolean;
                        error?: string;
                        savedResource?: Resource;
                        subscription?: OrgSubscription;
                      }>('/api/ai/generate', {
                        method: 'POST',
                        body: JSON.stringify({
                          topic: aiModTopic.trim(),
                          activityType: aiModType,
                          questionCount: 5,
                          autoSave: true,
                          status: 'published',
                        }),
                      });
                      if (data?.subscription) updateSubscriptionState(data.subscription);
                      else void refreshAuthSession();

                      if (!ok || !data?.savedResource) {
                        addToast({
                          type: 'error',
                          title: status === 402 ? 'Plan Limit Consumed' : 'AI Module Failed',
                          message: data?.error || 'Could not build new module.',
                        });
                        return;
                      }

                      const res = data.savedResource;
                      const nextModule: CourseModule = {
                        id: 'mod_' + Math.random().toString(36).substring(2, 9),
                        title: `Module ${course.modules.length + 1}: ${res.title}`,
                        resourceId: res.id,
                        resourceType: res.type,
                        order: course.modules.length + 1,
                        minScoreToUnlock: minScore,
                        estimatedMinutes: res.estimatedMinutes || 10,
                      };
                      await updateCourse(course.id, {
                        modules: [...course.modules, nextModule],
                      });
                      await queryClient.invalidateQueries({ queryKey: ['resources'] });
                      setAiModTopic('');
                      addToast({
                        type: 'success',
                        title: 'AI Module Appended',
                        message: `Generated "${res.title}" and inserted into syllabus.`,
                      });
                    } finally {
                      setAiModLoading(false);
                    }
                  }}
                  className="pt-6 border-t border-[#F5EFF2] space-y-3"
                >
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#3D172D] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#FF319F]" />
                    <span>AI Generate &amp; Append New Module</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={aiModTopic}
                        onChange={(e) => setAiModTopic(e.target.value)}
                        required
                        placeholder="New module topic (e.g. Meiosis & Genetic Variation)"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8DDE4] bg-white"
                      />
                    </div>
                    <select
                      value={aiModType}
                      onChange={(e) => setAiModType(e.target.value as typeof aiModType)}
                      className="px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-white"
                    >
                      <option value="quiz">Module Quiz</option>
                      <option value="lesson">Guided Lesson</option>
                      <option value="flashcards">Flashcards Deck</option>
                    </select>
                    <button
                      type="submit"
                      disabled={aiModLoading}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold text-white bg-[#3D172D] hover:bg-[#561D3E] cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                      <span>{aiModLoading ? 'Building...' : 'AI Add Module'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

