import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  HelpCircle,
  BookOpen,
  Layers,
  Presentation,
  GraduationCap,
  Sparkles,
  FileText,
  Video,
  Lock,
} from 'lucide-react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import type { ResourceType } from '../../types';

interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateModal: React.FC<CreateModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, addResource, addToast, isPlanExhausted, subscription } = useQuizbee();
  const canCreate = usePermission('content.create');
  const canUseAi = usePermission('ai.generate');
  const canManageCourses = usePermission('course.manage');
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('General');
  const [selectedType, setSelectedType] = useState<ResourceType>('quiz');
  const [creating, setCreating] = useState(false);

  if (!isOpen) return null;

  const contentTypes: Array<{
    type: ResourceType;
    label: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      type: 'quiz',
      label: 'Interactive Quiz',
      desc: 'Auto-graded & manual 21-type assessment',
      icon: <HelpCircle className="w-5 h-5" />,
      accent: 'bg-pink-50 text-[#FF319F] border-pink-200',
    },
    {
      type: 'lesson',
      label: 'Guided Lesson',
      desc: 'Combine teaching slides & knowledge checks',
      icon: <BookOpen className="w-5 h-5" />,
      accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      type: 'presentation',
      label: 'Slide Presentation',
      desc: 'Classroom lecture deck with polls',
      icon: <Presentation className="w-5 h-5" />,
      accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      type: 'flashcards',
      label: 'Flashcard Deck',
      desc: 'Self-paced term & definition review',
      icon: <Layers className="w-5 h-5" />,
      accent: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      type: 'worksheet',
      label: 'Digital Worksheet',
      desc: 'Homework problem set for classes',
      icon: <FileText className="w-5 h-5" />,
      accent: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      type: 'interactive_video',
      label: 'Interactive Video',
      desc: 'Embed questions at video timestamps',
      icon: <Video className="w-5 h-5" />,
      accent: 'bg-purple-50 text-purple-700 border-purple-200',
    },
  ];

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      addToast({
        title: 'Permission Required',
        message: 'Your administrator has not granted quiz-creation rights yet.',
        type: 'error',
      });
      return;
    }

    setCreating(true);
    try {
      const resourceTitle = title.trim() || `Untitled ${selectedType.replace('_', ' ')}`;
      const created = await addResource({
        title: resourceTitle,
        description: `${subject} learning activity created by ${currentUser?.name || 'Teacher'}`,
        type: selectedType,
        ownerId: currentUser?.id || '',
        ownerName: currentUser?.name || 'Teacher',
        organizationId: currentUser?.organizationId || 'org_campus',
        visibility: 'org',
        status: 'draft',
        tags: [subject],
        subjects: [subject],
        estimatedMinutes: selectedType === 'flashcards' ? 8 : 15,
        slides:
          selectedType === 'lesson' || selectedType === 'presentation'
            ? [{ id: `slide_${Date.now()}`, title: 'Introduction', content: 'Add lecture notes and key takeaways here.' }]
            : [],
        flashcards:
          selectedType === 'flashcards'
            ? [{ id: `fc_${Date.now()}`, front: 'Key Concept', back: 'Add definition or formula here.' }]
            : [],
        questions:
          selectedType === 'flashcards'
            ? []
            : [
                {
                  id: `q_${Date.now()}`,
                  type: 'multiple_choice',
                  prompt: 'Sample Question 1: Enter your question prompt here',
                  options: [
                    { id: 'opt_1', text: 'Option A (Correct)', isCorrect: true },
                    { id: 'opt_2', text: 'Option B', isCorrect: false },
                    { id: 'opt_3', text: 'Option C', isCorrect: false },
                  ],
                  explanation: 'Explain why Option A is correct.',
                  points: 100,
                  timeLimitSeconds: 30,
                },
              ],
      });

      if (created) {
        onClose();
        navigate(`/teacher/editor/${created.id}`);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#21151E]/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-2xl border border-[#E8DDE4] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-[#F5EFF2] flex items-center justify-between bg-[#FFF8F4]">
          <div>
            <h2 className="font-display text-lg font-black text-[#3D172D]">Create Learning Content</h2>
            <p className="text-xs text-[#756873]">Build quizzes, lessons, flashcards, or multi-module courses.</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {isPlanExhausted ? (
            <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
              <Lock className="w-8 h-8 text-rose-600 mx-auto" />
              <h3 className="font-bold text-sm text-rose-950">
                Plan Limit Consumed ({subscription?.usage?.quizzes ?? 0}/{subscription?.limits?.quizzes ?? 0} Quizzes)
              </h3>
              <p className="text-xs text-rose-800 max-w-md mx-auto">
                Your plan quota is exhausted. All quiz, AI, class, and hosting tools are locked until you purchase or renew a plan.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/teacher/billing');
                }}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Buy / Renew Plan Now
              </button>
            </div>
          ) : !canCreate ? (
            <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
              <Lock className="w-8 h-8 text-amber-600 mx-auto" />
              <h3 className="font-bold text-sm text-amber-900">Quiz Creation Rights Needed</h3>
              <p className="text-xs text-amber-800 max-w-md mx-auto">
                Your campus administrator controls which teachers can create and edit quizzes. Please contact your Admin to grant creation rights.
              </p>
            </div>
          ) : (
            <form onSubmit={handleCreateResource} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1.5">Activity Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Chapter 4 Cell Biology Quiz"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-sm focus:border-[#FF319F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1.5">Subject / Department</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Biology, Mathematics, CS"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-sm focus:border-[#FF319F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-2">Content Format</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {contentTypes.map((item) => {
                    const active = selectedType === item.type;
                    return (
                      <button
                        type="button"
                        key={item.type}
                        onClick={() => setSelectedType(item.type)}
                        className={`p-3 rounded-2xl border-2 text-left flex items-start gap-3 transition-all cursor-pointer ${
                          active
                            ? 'border-[#FF319F] bg-pink-50/40 shadow-xs'
                            : 'border-[#E8DDE4] hover:border-[#3D172D]/30 bg-white'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.accent}`}>
                          {item.icon}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#3D172D]">{item.label}</p>
                          <p className="text-[11px] text-[#756873] leading-snug">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F5EFF2]">
                <div className="flex items-center gap-2">
                  {canUseAi && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/teacher/ai');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate with AI
                    </button>
                  )}
                  {canManageCourses && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/teacher/courses');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      Build a Course
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2.5 rounded-xl bg-[#FF319F] hover:bg-[#E01C86] disabled:opacity-60 text-white text-xs font-black shadow-sm cursor-pointer"
                >
                  {creating ? 'Creating...' : 'Create & Open Editor'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
