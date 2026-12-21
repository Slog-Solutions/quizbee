import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Eye,
  Film,
  Layers,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  X,
  HelpCircle,
} from 'lucide-react';
import {
  QUESTION_TYPE_META,
  getDefaultQuestionPayload,
  type QuestionType,
} from '../../../shared/questionTypes';
import {
  RESOURCE_TYPES,
  type FlashcardItem,
  type InteractiveVideoData,
  type PassageItem,
  type ResourceType,
  type SlideItem,
} from '../../../shared/resourceTypes';
import { QUESTION_TYPE_PLUGINS, QUESTION_TYPE_REGISTRY } from '../../questionTypes/registry';
import { QuestionPlayer } from '../../questionTypes/QuestionPlayer';
import { AccommodationControls } from '../../accommodations/AccommodationProvider';
import { UploadControl } from '../../components/common/UploadControl';
import { AssignModal } from '../../components/app/AssignModal';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { useTrack } from '../../hooks/useTrack';
import { apiRequest } from '../../utils/api';
import type { Question, Resource, StandardItem, SubmissionResponse, OrgSubscription } from '../../types';

export const EditorPage: React.FC = () => {
  const { resourceId } = useParams<{ resourceId: string }>();
  const {
    getResource,
    updateResource,
    addToast,
    isPlanExhausted,
    refreshAuthSession,
    updateSubscriptionState,
  } = useQuizbee();
  const { isEducation, track } = useTrack();
  const navigate = useNavigate();

  const cachedResource = getResource(resourceId || '');
  const canUseAi = usePermission('ai.generate');
  const [fetchedResource, setFetchedResource] = useState<Resource | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiSubtopic, setAiSubtopic] = useState('');
  const [aiNotes, setAiNotes] = useState('');
  const [aiCount, setAiCount] = useState(3);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiQuickGenerating, setAiQuickGenerating] = useState(false);

  const resource = cachedResource || fetchedResource;
  const libraryPath = '/teacher/library';

  useEffect(() => {
    if (!resourceId || cachedResource) return;
    let cancelled = false;
    setIsFetching(true);
    apiRequest<Resource>(`/api/resources/${resourceId}`)
      .then((res) => {
        if (!cancelled && res.ok && res.data?.id) {
          setFetchedResource(res.data);
        }
      })
      .finally(() => {
        if (!cancelled) setIsFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [resourceId, cachedResource]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('quiz');
  const [visibility, setVisibility] = useState<string>('org');
  const [subjectsText, setSubjectsText] = useState('');
  const [gradesText, setGradesText] = useState('');
  const [selectedStandards, setSelectedStandards] = useState<string[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [slides, setSlides] = useState<SlideItem[]>([]);
  const [passages, setPassages] = useState<PassageItem[]>([]);
  const [video, setVideo] = useState<InteractiveVideoData>({ url: '', durationSeconds: 0, pausePoints: [] });
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>([]);

  const [standardsCatalog, setStandardsCatalog] = useState<StandardItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [flippedPreview, setFlippedPreview] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState('Not saved yet');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewResponse, setPreviewResponse] = useState<SubmissionResponse | undefined>(undefined);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [pointsDraft, setPointsDraft] = useState<string>('100');

  useEffect(() => {
    const activeQ = questions[selectedIndex];
    if (activeQ) {
      setPointsDraft(String(activeQ.points ?? 100));
    }
  }, [selectedIndex, questions[selectedIndex]?.id]);

  useEffect(() => {
    apiRequest<StandardItem[]>('/api/standards').then((res) => {
      if (res.ok && Array.isArray(res.data)) setStandardsCatalog(res.data);
    });
  }, []);

  useEffect(() => {
    if (!resource) return;
    setTitle(resource.title || '');
    setDescription(resource.description || '');
    setResourceType(resource.type || 'quiz');
    setVisibility(resource.visibility || 'org');
    setSubjectsText((resource.subjects || []).join(', '));
    setGradesText((resource.grades || []).join(', '));
    setSelectedStandards(resource.standards || []);
    setQuestions((resource.questions || []) as Question[]);
    setSlides(resource.slides || []);
    setPassages(resource.passages || []);
    setVideo(resource.video || { url: '', durationSeconds: 0, pausePoints: [] });
    setFlashcards(resource.flashcards || []);
    setSelectedIndex(0);
  }, [resource?.id]);

  const validateActivityForDelivery = (): boolean => {
    if ((resourceType === 'quiz' || resourceType === 'worksheet') && questions.length === 0) {
      addToast({
        type: 'error',
        title: 'Activity Empty',
        message: 'Add at least one question before delivering this activity.',
      });
      return false;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!String(q.prompt || '').trim()) {
        addToast({
          type: 'error',
          title: `Question #${i + 1} Incomplete`,
          message: 'Every question needs a prompt before delivery.',
        });
        setSelectedIndex(i);
        return false;
      }
      if (['multiple_choice', 'multiple_select', 'true_false', 'dropdown'].includes(q.type)) {
        const hasMarkedRight =
          (q.options || []).some((opt) => Boolean(opt.isCorrect)) ||
          Boolean((q.answerKey as { correctOptionIds?: string[] } | undefined)?.correctOptionIds?.length);
        if (!hasMarkedRight) {
          addToast({
            type: 'error',
            title: `Missing Answer Key on Q${i + 1}`,
            message: 'Select at least one correct choice before delivering.',
          });
          setSelectedIndex(i);
          return false;
        }
      }
    }

    return true;
  };

  const persistChanges = async (silent = false) => {
    if (!resource) return;
    setIsSaving(true);
    const payload: Partial<Resource> = {
      title: title || 'Untitled Activity',
      description,
      type: resourceType,
      visibility: visibility as Resource['visibility'],
      subjects: subjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      grades: gradesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      standards: selectedStandards,
      questions,
      slides,
      passages,
      video,
      flashcards,
    };
    await updateResource(resource.id, payload);
    setIsSaving(false);
    setLastSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    if (!silent) {
      addToast({ type: 'success', title: 'Activity Saved', message: 'Normalized and persisted to MongoDB.' });
    }
  };

  useEffect(() => {
    if (!resource) return;
    const timer = setTimeout(() => {
      void persistChanges(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [
    title,
    description,
    resourceType,
    visibility,
    subjectsText,
    gradesText,
    selectedStandards,
    questions,
    slides,
    passages,
    video,
    flashcards,
  ]);

  const filteredTypePlugins = useMemo(
    () =>
      QUESTION_TYPE_PLUGINS.filter((p) =>
        categoryFilter === 'all' ? true : p.meta.category === categoryFilter
      ),
    [categoryFilter]
  );

  if (isFetching && !resource) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4]">
        <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDE4] text-center max-w-md shadow-xl">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#3D172D] mb-2">Resource Not Found</h2>
          <p className="text-xs text-[#756873] mb-6">
            The resource you are trying to edit does not exist or is outside your workspace scope.
          </p>
          <Link
            to={libraryPath}
            className="px-6 py-2.5 rounded-full text-xs font-bold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
          >
            Return to Library
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[selectedIndex];
  const currentPlugin = currentQuestion ? QUESTION_TYPE_REGISTRY[currentQuestion.type] : undefined;

  const handleAddQuestion = (type: QuestionType = 'multiple_choice') => {
    const created = getDefaultQuestionPayload(type) as Question;
    setQuestions((prev) => [...prev, created]);
    setSelectedIndex(questions.length);
  };

  const handleUpdateCurrentQuestion = (updates: Partial<Question>) => {
    if (!currentQuestion) return;
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === selectedIndex ? { ...q, ...updates } : q))
    );
  };

  const handleMoveQuestion = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= questions.length) return;
    const copy = [...questions];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setQuestions(copy);
    setSelectedIndex(nextIdx);
  };

  const handleDuplicateQuestion = (idx: number) => {
    const target = questions[idx];
    const clone: Question = {
      ...target,
      id: `q_${Math.random().toString(36).slice(2, 9)}`,
      prompt: `${target.prompt} (Copy)`,
      options: (target.options || []).map((o) => ({
        ...o,
        id: `opt_${Math.random().toString(36).slice(2, 9)}`,
      })),
    };
    const next = [...questions];
    next.splice(idx + 1, 0, clone);
    setQuestions(next);
    setSelectedIndex(idx + 1);
  };

  const handleDeleteQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
    setSelectedIndex((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const toggleStandard = (code: string) => {
    setSelectedStandards((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleAiAppendQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiGenerating(true);
    try {
      const { ok, status, data } = await apiRequest<{
        success?: boolean;
        error?: string;
        subscription?: OrgSubscription;
        resource?: {
          questions?: Question[];
          flashcards?: FlashcardItem[];
          slides?: SlideItem[];
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic: aiSubtopic.trim() || title || 'Study Check',
          content: aiNotes.trim(),
          sourceType: aiNotes.trim() ? 'pasted' : 'prompt',
          questionCount: aiCount,
          difficulty: 'intermediate',
          activityType: resourceType,
          includeExplanations: true,
        }),
      });
      if (data?.subscription) updateSubscriptionState(data.subscription);
      else void refreshAuthSession();

      if (!ok || !data?.resource) {
        addToast({
          title: status === 402 ? 'Plan Limit Consumed' : 'AI Generation Failed',
          message: data?.error || 'Try refining your prompt.',
          type: 'error',
        });
        return;
      }

      let appendedCount = 0;
      if (resourceType === 'flashcards' && data.resource.flashcards?.length) {
        setFlashcards((prev) => [...prev, ...data.resource!.flashcards!]);
        appendedCount += data.resource.flashcards.length;
      }
      if ((resourceType === 'lesson' || resourceType === 'presentation') && data.resource.slides?.length) {
        setSlides((prev) => [...prev, ...data.resource!.slides!]);
      }
      if (data.resource.questions?.length && resourceType !== 'flashcards') {
        const startIndex = questions.length;
        setQuestions((prev) => [...prev, ...data.resource!.questions!]);
        setSelectedIndex(startIndex);
        appendedCount += data.resource.questions.length;
      }

      setAiDrawerOpen(false);
      setAiSubtopic('');
      setAiNotes('');
      addToast({
        title: 'AI Content Added',
        message: `Appended ${appendedCount || data.resource.questions?.length || 0} generated item(s).`,
        type: 'success',
      });
    } finally {
      setAiGenerating(false);
    }
  };

  const handleQuickAiFlashcards = async () => {
    setAiQuickGenerating(true);
    try {
      const { ok, status, data } = await apiRequest<{
        success?: boolean;
        error?: string;
        subscription?: OrgSubscription;
        resource?: { flashcards?: FlashcardItem[] };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic: title || 'Key Academic Vocabulary',
          sourceType: 'prompt',
          questionCount: 5,
          activityType: 'flashcards',
        }),
      });
      if (data?.subscription) updateSubscriptionState(data.subscription);
      else void refreshAuthSession();
      if (!ok || !data?.resource?.flashcards?.length) {
        addToast({
          title: status === 402 ? 'Plan Limit Consumed' : 'AI Flashcards Failed',
          message: data?.error || 'Could not generate flashcards.',
          type: 'error',
        });
        return;
      }
      setFlashcards((prev) => [...prev, ...data.resource!.flashcards!]);
      addToast({
        title: 'AI Flashcards Generated',
        message: `Added ${data.resource.flashcards.length} flashcard(s).`,
        type: 'success',
      });
    } finally {
      setAiQuickGenerating(false);
    }
  };

  const handleQuickAiFromPassage = async () => {
    const passageText = passages.map((p) => `${p.title}\n${p.content}`).join('\n\n').trim();
    if (!passageText) return;
    setAiQuickGenerating(true);
    try {
      const { ok, status, data } = await apiRequest<{
        success?: boolean;
        error?: string;
        subscription?: OrgSubscription;
        resource?: { questions?: Question[] };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic: passages[0]?.title || title || 'Reading Comprehension',
          content: passageText,
          sourceType: 'pasted',
          questionCount: 4,
          activityType: 'quiz',
          includeExplanations: true,
        }),
      });
      if (data?.subscription) updateSubscriptionState(data.subscription);
      else void refreshAuthSession();
      if (!ok || !data?.resource?.questions?.length) {
        addToast({
          title: status === 402 ? 'Plan Limit Consumed' : 'AI Passage Synthesis Failed',
          message: data?.error || 'Could not synthesize questions from passage.',
          type: 'error',
        });
        return;
      }
      const startIndex = questions.length;
      setQuestions((prev) => [...prev, ...data.resource!.questions!]);
      setSelectedIndex(startIndex);
      addToast({
        title: 'Passage Questions Added',
        message: `Generated ${data.resource.questions.length} comprehension question(s).`,
        type: 'success',
      });
    } finally {
      setAiQuickGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F4] text-[#21151E]">
      {/* Studio Top Bar */}
      <header className="h-16 bg-white border-b border-[#E8DDE4] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate(libraryPath)}
            className="p-2 rounded-xl hover:bg-[#F5EFF2] text-[#3D172D] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Activity Title"
            className="text-sm sm:text-base font-black text-[#3D172D] bg-transparent border-b border-transparent focus:border-[#FF319F] focus:outline-none truncate max-w-xs sm:max-w-sm"
          />
          <select
            aria-label="Resource format"
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as ResourceType)}
            className="px-2.5 py-1 rounded-lg bg-[#FFF8F4] border border-[#E8DDE4] text-xs font-bold text-[#3D172D]"
          >
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#756873] px-2.5">
            {isSaving ? (
              <span className="text-amber-600">Saving...</span>
            ) : (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Saved {lastSaved}</span>
              </>
            )}
          </span>

          {canUseAi && (
            <button
              type="button"
              onClick={() => {
                setAiSubtopic(title || '');
                setAiDrawerOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#FF319F]/40 bg-[#FFF8F4] hover:bg-[#FCEFF7] text-xs font-extrabold text-[#3D172D] flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
              <span className="hidden sm:inline">AI Add</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setPreviewResponse(undefined);
              setPreviewOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#E8DDE4] bg-white hover:bg-[#F5EFF2] text-xs font-bold text-[#3D172D] flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#FF319F]" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => persistChanges(false)}
            className="px-3 py-1.5 rounded-xl bg-[#3D172D] text-white text-xs font-bold hover:bg-[#561D3E] flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              if (!validateActivityForDelivery()) return;
              await persistChanges(true);
              setAssignModalOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#FF319F] text-[#3D172D] text-xs font-extrabold hover:bg-[#ff4aa8] flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Deliver</span>
          </button>
        </div>
      </header>

      {/* Specialized Format Panels for Flashcards / Video / Passage / Presentation */}
      {resourceType === 'flashcards' && (
        <div className="max-w-5xl w-full mx-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#3D172D] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#FF319F]" />
                <span>Flashcard Deck ({flashcards.length} cards)</span>
              </h2>
              <div className="flex items-center gap-2">
                {canUseAi && !isPlanExhausted && (
                  <button
                    type="button"
                    disabled={aiQuickGenerating}
                    onClick={() => void handleQuickAiFlashcards()}
                    className="px-3 py-1.5 rounded-xl bg-[#3D172D] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                    <span>{aiQuickGenerating ? 'Generating...' : 'AI Cards'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const next: FlashcardItem = {
                      id: `fc_${Math.random().toString(36).slice(2, 7)}`,
                      front: 'New Concept Term',
                      back: 'Definition or formula explanation',
                      hint: '',
                    };
                    setFlashcards((prev) => [...prev, next]);
                    setSelectedCardIdx(flashcards.length);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FF319F] text-[#3D172D] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Card
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {flashcards.map((card, i) => (
                <div
                  key={card.id}
                  onClick={() => {
                    setSelectedCardIdx(i);
                    setFlippedPreview(false);
                  }}
                  className={`p-3 rounded-2xl border cursor-pointer space-y-2 ${
                    selectedCardIdx === i ? 'border-[#FF319F] bg-[#FFF8F4]' : 'border-[#E8DDE4]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#3D172D]">
                    <span>Card #{i + 1}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFlashcards((prev) => prev.filter((_, idx) => idx !== i));
                      }}
                      className="text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={card.front}
                    onChange={(e) =>
                      setFlashcards((prev) =>
                        prev.map((c, idx) => (idx === i ? { ...c, front: e.target.value } : c))
                      )
                    }
                    placeholder="Front prompt"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={card.back}
                    onChange={(e) =>
                      setFlashcards((prev) =>
                        prev.map((c, idx) => (idx === i ? { ...c, back: e.target.value } : c))
                      )
                    }
                    placeholder="Back answer"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 flex flex-col items-center justify-center space-y-4">
            <span className="text-xs font-bold text-[#756873]">Interactive Flip Card Preview</span>
            {flashcards[selectedCardIdx] ? (
              <button
                type="button"
                onClick={() => setFlippedPreview((p) => !p)}
                className="w-full h-56 rounded-3xl bg-gradient-to-br from-[#3D172D] to-[#561D3E] text-white p-6 flex flex-col items-center justify-center text-center shadow-xl cursor-pointer"
              >
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FFC48A] mb-2">
                  {flippedPreview ? 'Back (Answer)' : 'Front (Term)'} • Click to Flip
                </span>
                <p className="text-lg font-black">
                  {flippedPreview ? flashcards[selectedCardIdx].back : flashcards[selectedCardIdx].front}
                </p>
              </button>
            ) : (
              <p className="text-xs text-[#756873]">Add a flashcard on the left to preview it here.</p>
            )}
          </div>
        </div>
      )}

      {resourceType === 'interactive_video' && (
        <div className="max-w-5xl w-full mx-auto px-6 pt-5">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-black text-[#3D172D]">
                <Film className="w-4 h-4 text-[#FF319F]" />
                <span>Interactive Video Source</span>
              </div>
              <UploadControl
                label="Video File or Stream URL"
                value={video.url}
                accept="video/*"
                onChange={(url) => setVideo((v) => ({ ...v, url }))}
              />
              {video.url && (
                <video src={video.url} controls className="w-full h-44 rounded-2xl bg-black" />
              )}
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#3D172D]">
                  Pause-Point Timeline ({video.pausePoints.length} checkpoints)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const q = getDefaultQuestionPayload('multiple_choice') as Question;
                    setQuestions((prev) => [...prev, q]);
                    setVideo((v) => ({
                      ...v,
                      pausePoints: [
                        ...v.pausePoints,
                        {
                          id: `pp_${Math.random().toString(36).slice(2, 7)}`,
                          timeSeconds: (v.pausePoints.length + 1) * 30,
                          questionId: q.id,
                          title: `Checkpoint at ${(v.pausePoints.length + 1) * 30}s`,
                        },
                      ],
                    }));
                  }}
                  className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Pause Point
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {video.pausePoints.map((pp, i) => (
                  <div key={pp.id} className="grid grid-cols-12 gap-2 items-center text-xs">
                    <input
                      type="number"
                      min={0}
                      value={pp.timeSeconds}
                      onChange={(e) =>
                        setVideo((v) => ({
                          ...v,
                          pausePoints: v.pausePoints.map((p, idx) =>
                            idx === i ? { ...p, timeSeconds: Number(e.target.value) || 0 } : p
                          ),
                        }))
                      }
                      className="col-span-3 px-2 py-1.5 rounded-lg border border-[#E8DDE4] font-mono"
                    />
                    <input
                      type="text"
                      value={pp.title || ''}
                      onChange={(e) =>
                        setVideo((v) => ({
                          ...v,
                          pausePoints: v.pausePoints.map((p, idx) =>
                            idx === i ? { ...p, title: e.target.value } : p
                          ),
                        }))
                      }
                      placeholder="Checkpoint label"
                      className="col-span-5 px-2 py-1.5 rounded-lg border border-[#E8DDE4]"
                    />
                    <select
                      value={pp.questionId}
                      onChange={(e) =>
                        setVideo((v) => ({
                          ...v,
                          pausePoints: v.pausePoints.map((p, idx) =>
                            idx === i ? { ...p, questionId: e.target.value } : p
                          ),
                        }))
                      }
                      className="col-span-4 px-2 py-1.5 rounded-lg border border-[#E8DDE4]"
                    >
                      <option value="">Select item</option>
                      {questions.map((q, qIdx) => (
                        <option key={q.id} value={q.id}>
                          Q{qIdx + 1}: {q.prompt.slice(0, 20)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {resourceType === 'passage' && (
        <div className="max-w-5xl w-full mx-auto px-6 pt-5">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-[#3D172D]">
                <BookOpen className="w-4 h-4 text-[#FF319F]" />
                <span>Reading Passage Stimulus ({passages.length} sections)</span>
              </div>
              <div className="flex items-center gap-2">
                {canUseAi && !isPlanExhausted && passages.length > 0 && (
                  <button
                    type="button"
                    disabled={aiQuickGenerating}
                    onClick={() => void handleQuickAiFromPassage()}
                    className="px-3 py-1 rounded-full bg-[#3D172D] text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3 text-[#FF319F]" />
                    <span>{aiQuickGenerating ? 'Generating...' : 'AI Passage Questions'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setPassages((prev) => [
                      ...prev,
                      {
                        id: `pas_${Math.random().toString(36).slice(2, 7)}`,
                        title: `Passage ${prev.length + 1}`,
                        content: 'Paste reading excerpt or primary source text here...',
                      },
                    ])
                  }
                  className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Passage
                </button>
              </div>
            </div>
            {passages.map((p, i) => (
              <div key={p.id} className="space-y-2 p-3 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4]">
                <input
                  type="text"
                  value={p.title}
                  onChange={(e) =>
                    setPassages((prev) =>
                      prev.map((item, idx) => (idx === i ? { ...item, title: e.target.value } : item))
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs font-bold"
                />
                <textarea
                  rows={4}
                  value={p.content}
                  onChange={(e) =>
                    setPassages((prev) =>
                      prev.map((item, idx) => (idx === i ? { ...item, content: e.target.value } : item))
                    )
                  }
                  className="w-full p-2.5 rounded-lg border border-[#E8DDE4] bg-white text-xs leading-relaxed"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {resourceType === 'presentation' && (
        <div className="max-w-5xl w-full mx-auto px-6 pt-5">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#3D172D]">
                Presentation Slide Deck ({slides.length} slides)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setSlides((prev) => [
                    ...prev,
                    {
                      id: `sl_${Math.random().toString(36).slice(2, 7)}`,
                      title: `Slide ${prev.length + 1}`,
                      content: 'Key concept bullet points...',
                    },
                  ])
                }
                className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Deck Slide
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {slides.map((sl, i) => (
                <div key={sl.id} className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2">
                  <input
                    type="text"
                    value={sl.title}
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((s, idx) => (idx === i ? { ...s, title: e.target.value } : s))
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs font-bold"
                  />
                  <textarea
                    rows={3}
                    value={sl.content}
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((s, idx) => (idx === i ? { ...s, content: e.target.value } : s))
                      )
                    }
                    className="w-full p-2 rounded-lg border border-[#E8DDE4] bg-white text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main 3-Column Question Registry Builder (always available for quiz checkpoints across formats) */}
      {resourceType !== 'flashcards' && (
        <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Question List + 21-Type Palette */}
          <aside className="lg:col-span-3 bg-white rounded-3xl border border-[#E8DDE4] p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#3D172D] uppercase tracking-wider">
                  Items ({questions.length})
                </h3>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('multiple_choice')}
                  className="text-xs font-bold text-[#FF319F] cursor-pointer"
                >
                  + Quick MCQ
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    onClick={() => setSelectedIndex(idx)}
                    className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                      selectedIndex === idx
                        ? 'border-[#FF319F] bg-[#FFF8F4]'
                        : 'border-[#F5EFF2] hover:bg-[#FFF8F4]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-black text-[#FF319F] uppercase">
                        #{idx + 1} • {QUESTION_TYPE_META[q.type]?.shortLabel || q.type}
                      </p>
                      <p className="text-xs font-bold text-[#3D172D] truncate">{q.prompt || 'Untitled'}</p>
                    </div>
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveQuestion(idx, -1);
                        }}
                        className="p-0.5 text-[#756873] hover:text-[#3D172D] cursor-pointer"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveQuestion(idx, 1);
                        }}
                        className="p-0.5 text-[#756873] hover:text-[#3D172D] cursor-pointer"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E8DDE4] space-y-2">
              <p className="text-[11px] font-black text-[#3D172D] uppercase tracking-wider">
                Add from Question Registry (21 Types)
              </p>
              <div className="flex flex-wrap gap-1">
                {['all', 'core', 'interactive', 'stem', 'open', 'content'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-[#3D172D] text-white'
                        : 'bg-[#F5EFF2] text-[#756873]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
                {filteredTypePlugins.map((plugin) => (
                  <button
                    key={plugin.meta.type}
                    type="button"
                    onClick={() => handleAddQuestion(plugin.meta.type)}
                    className="text-left p-2 rounded-xl border border-[#E8DDE4] hover:border-[#FF319F] bg-[#FFF8F4] cursor-pointer"
                  >
                    <p className="text-[11px] font-black text-[#3D172D] truncate">
                      {plugin.meta.label}
                    </p>
                    <p className="text-[9px] text-[#756873] uppercase">{plugin.meta.scoringMode}</p>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* CENTER: Active Question Editor Canvas */}
          <main className="lg:col-span-6 bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-4">
            {currentQuestion && currentPlugin ? (
              <>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8DDE4]">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FF319F]/15 text-[#3D172D] text-[10px] font-black uppercase">
                      {currentPlugin.meta.label}
                    </span>
                    <p className="text-[11px] text-[#756873] mt-1">{currentPlugin.meta.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicateQuestion(selectedIndex)}
                      title="Duplicate item"
                      className="p-2 rounded-xl bg-[#F5EFF2] text-[#3D172D] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(selectedIndex)}
                      title="Delete item"
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#3D172D]">Question Prompt</label>
                  <textarea
                    rows={2}
                    value={currentQuestion.prompt}
                    onChange={(e) => handleUpdateCurrentQuestion({ prompt: e.target.value })}
                    className="w-full p-3 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-sm font-bold text-[#3D172D]"
                  />
                </div>

                <UploadControl
                  label="Question Media (Image / Audio / Video)"
                  value={currentQuestion.media?.url || currentQuestion.mediaUrl || ''}
                  onChange={(url) =>
                    handleUpdateCurrentQuestion({
                      mediaUrl: url,
                      media: url ? { url, type: 'image' } : undefined,
                    })
                  }
                />

                <div className="pt-2 border-t border-[#E8DDE4]">
                  <currentPlugin.Editor
                    question={currentQuestion}
                    onChange={handleUpdateCurrentQuestion}
                  />
                </div>

                <div className="space-y-1 pt-2 border-t border-[#E8DDE4]">
                  <label className="block text-xs font-bold text-[#3D172D]">Answer Explanation (Hidden from students until revealed)</label>
                  <textarea
                    rows={2}
                    value={currentQuestion.explanation || ''}
                    onChange={(e) => handleUpdateCurrentQuestion({ explanation: e.target.value })}
                    placeholder="Shown after answer review..."
                    className="w-full p-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs"
                  />
                </div>
              </>
            ) : (
              <div className="text-center py-16 space-y-3">
                <Sparkles className="w-10 h-10 text-[#FF319F] mx-auto" />
                <p className="text-sm font-bold text-[#3D172D]">No items yet</p>
                <p className="text-xs text-[#756873]">
                  Pick any of the 21 question types from the registry on the left to add your first item.
                </p>
              </div>
            )}
          </main>

          {/* RIGHT: Scoring, Time, Visibility, & Standards */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-4">
              <h3 className="text-xs font-black text-[#3D172D] uppercase tracking-wider">
                Item Settings
              </h3>

              {currentQuestion && currentQuestion.type !== 'slide' && (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#756873]">
                      <Clock className="w-3 h-3 text-[#FF319F]" />
                      <span>Time Limit</span>
                    </div>
                    <select
                      value={currentQuestion.timeLimitSeconds ?? 30}
                      onChange={(e) =>
                        handleUpdateCurrentQuestion({ timeLimitSeconds: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-[#F5EFF2]"
                    >
                      <option value={15}>15 Seconds</option>
                      <option value={30}>30 Seconds</option>
                      <option value={45}>45 Seconds</option>
                      <option value={60}>1 Minute</option>
                      <option value={120}>2 Minutes</option>
                      <option value={0}>Unlimited</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="question-points-input"
                      className="flex items-center gap-1.5 text-[11px] font-bold text-[#756873]"
                    >
                      <Award className="w-3 h-3 text-emerald-600" />
                      <span>Points</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="question-points-input"
                        type="number"
                        min={0}
                        max={10000}
                        step={1}
                        inputMode="numeric"
                        placeholder="100"
                        value={pointsDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setPointsDraft(raw);
                          if (raw.trim() !== '') {
                            const parsed = Number(raw);
                            if (Number.isFinite(parsed)) {
                              const clamped = Math.max(0, Math.min(10000, Math.round(parsed)));
                              handleUpdateCurrentQuestion({ points: clamped });
                            }
                          }
                        }}
                        onBlur={() => {
                          const parsed = Number(pointsDraft);
                          const clamped =
                            pointsDraft.trim() !== '' && Number.isFinite(parsed)
                              ? Math.max(0, Math.min(10000, Math.round(parsed)))
                              : 0;
                          setPointsDraft(String(clamped));
                          handleUpdateCurrentQuestion({ points: clamped });
                        }}
                        className="w-full px-3 py-2 pr-14 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-[#F5EFF2] text-[#21151E] focus:outline-none focus:border-[#FF319F] focus:bg-white transition-colors"
                      />
                      <span className="absolute right-3 text-[11px] font-bold text-[#756873] pointer-events-none">
                        Points
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-3">
              <h3 className="text-xs font-black text-[#3D172D] uppercase tracking-wider">
                Visibility &amp; Metadata
              </h3>
              <div>
                <label className="block text-[11px] font-bold text-[#756873] mb-1">Visibility ({track})</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-[#F5EFF2]"
                >
                  <option value="org">Campus Library (All Teachers)</option>
                  <option value="class">Class Only</option>
                  <option value="private">Private Draft (Only Me)</option>
                  <option value="public">Public Campus Showcase</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#756873] mb-1">Subjects (comma-separated)</label>
                <input
                  type="text"
                  value={subjectsText}
                  onChange={(e) => setSubjectsText(e.target.value)}
                  placeholder="Biology, Algebra I"
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#E8DDE4] bg-[#FFF8F4]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#756873] mb-1">Grades (comma-separated)</label>
                <input
                  type="text"
                  value={gradesText}
                  onChange={(e) => setGradesText(e.target.value)}
                  placeholder="8, 9, 10"
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#E8DDE4] bg-[#FFF8F4]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#756873] mb-1">Aligned Standards</label>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {standardsCatalog.map((std) => (
                    <label
                      key={std.id}
                      className="flex items-start gap-2 text-[11px] p-1.5 rounded-lg hover:bg-[#FFF8F4] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedStandards.includes(std.code)}
                        onChange={() => toggleStandard(std.code)}
                      />
                      <span className="font-semibold text-[#3D172D]">{std.code}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Interactive Player + Accommodations Preview Modal */}
      {previewOpen && currentQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[#FFF8F4] rounded-3xl max-w-2xl w-full border border-[#E8DDE4] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8DDE4] pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FF319F] text-[#3D172D]">
                  Registry Player Preview
                </span>
                <span className="text-xs text-[#756873]">
                  Item {selectedIndex + 1} of {questions.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F5EFF2] cursor-pointer"
              >
                <X className="w-5 h-5 text-[#3D172D]" />
              </button>
            </div>

            <AccommodationControls compact promptText={currentQuestion.prompt} />

            <div className="p-5 rounded-2xl bg-white border border-[#E8DDE4]">
              <QuestionPlayer
                showPrompt
                question={currentQuestion}
                value={previewResponse}
                onChange={setPreviewResponse}
              />
            </div>

            {currentPlugin && previewResponse && (
              <currentPlugin.Review question={currentQuestion} value={previewResponse} />
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {aiDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-[#E8DDE4] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F5EFF2] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF319F]" />
                <h3 className="text-sm font-black text-[#3D172D]">AI Question Auto-Generator</h3>
              </div>
              <button
                type="button"
                onClick={() => setAiDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F5EFF2] cursor-pointer"
              >
                <X className="w-4 h-4 text-[#756873]" />
              </button>
            </div>

            <form onSubmit={handleAiAppendQuestions} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Topic / Sub-skill</label>
                <input
                  type="text"
                  value={aiSubtopic}
                  onChange={(e) => setAiSubtopic(e.target.value)}
                  placeholder="e.g. Osmosis, Covalent Bonding, Merge Sort"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Optional Study Notes / Paragraph</label>
                <textarea
                  rows={3}
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  placeholder="Paste key facts or textbook definitions to generate directly from your notes..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DDE4] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Questions to Add</label>
                <select
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                >
                  <option value={2}>2 Questions</option>
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAiDrawerOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-[#756873] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={aiGenerating}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiGenerating ? 'Generating...' : 'Generate & Append'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resource && (
        <AssignModal
          isOpen={assignModalOpen}
          onClose={() => setAssignModalOpen(false)}
          resource={resource}
        />
      )}
    </div>
  );
};
