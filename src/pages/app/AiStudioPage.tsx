import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { useQueryClient } from '../../hooks/queries/useQuizbeeQueries';
import type { Question, ResourceType, SlideItem, FlashcardItem, OrgSubscription } from '../../types';
import { apiRequest } from '../../utils/api';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import {
  Sparkles,
  FileText,
  UploadCloud,
  Globe,
  Video,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Edit3,
  Check,
  Zap,
  Radio,
  Users,
  Layers,
  BookOpen,
  Lock,
} from 'lucide-react';

interface AiStatusResponse {
  configured: boolean;
  provider: string;
  model: string;
  engineLabel: string;
}

export const AiStudioPage: React.FC = () => {
  const {
    addResource,
    createAssignment,
    createSession,
    classes,
    currentUser,
    addToast,
    subscription,
    isPlanExhausted,
    refreshAuthSession,
    updateSubscriptionState,
  } = useQuizbee();
  const canAssign = usePermission('assignment.assign');
  const canHost = usePermission('session.host');
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [sourceType, setSourceType] = useState<'prompt' | 'document' | 'url' | 'youtube' | 'pasted'>('prompt');
  const [outputType, setOutputType] = useState<ResourceType>('quiz');
  const [promptText, setPromptText] = useState('Cellular Respiration, Photosynthesis & ATP Synthesis');
  const [pastedText, setPastedText] = useState('');
  const [documentText, setDocumentText] = useState('');
  const [webUrl, setWebUrl] = useState('https://en.wikipedia.org/wiki/Cellular_respiration');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [questionCount, setQuestionCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<'Foundational' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [questionMix, setQuestionMix] = useState<'mix' | 'multiple_choice' | 'true_false' | 'short_text' | 'fill_blank'>('mix');
  const [gradeLevel, setGradeLevel] = useState('High School & College');
  const [includeExplanations, setIncludeExplanations] = useState(true);
  const [autoAssignClassId, setAutoAssignClassId] = useState<string>('');
  const [autoDueDate, setAutoDueDate] = useState<string>(() =>
    new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [isAutomating, setIsAutomating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [generatedTitle, setGeneratedTitle] = useState('');
  const [generatedDescription, setGeneratedDescription] = useState('');
  const [generatedSlides, setGeneratedSlides] = useState<SlideItem[]>([]);
  const [generatedFlashcards, setGeneratedFlashcards] = useState<FlashcardItem[]>([]);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[] | null>(null);
  const [aiDraftReceipt, setAiDraftReceipt] = useState<string | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    void apiRequest<AiStatusResponse>('/api/ai/status').then(({ ok, data }) => {
      if (ok && data?.engineLabel) setAiStatus(data);
    });
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    try {
      const raw = await file.text();
      // Extract clean readable text segments even from mixed-encoding documents
      const cleaned = raw
        .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 8000);
      setDocumentText(cleaned);
      addToast({
        type: 'info',
        title: 'Study Document Parsed',
        message: `${file.name} loaded (${cleaned.length} readable characters).`,
      });
    } catch {
      addToast({
        type: 'info',
        title: 'Document Attached',
        message: `${file.name} ready for topic synthesis.`,
      });
    }
  };

  const resolveSourceInputs = () => {
    const topic =
      sourceType === 'pasted'
        ? pastedText.split(/[.!?\n]/)[0]?.trim()?.slice(0, 80) || 'Study Notes Assessment'
        : sourceType === 'url'
        ? webUrl.trim() || promptText.trim() || 'Web Article Study Guide'
        : sourceType === 'document'
        ? (uploadedFileName ? uploadedFileName.replace(/\.[^.]+$/, '') : '') || promptText.trim() || 'Uploaded Document'
        : sourceType === 'youtube'
        ? 'Video Lesson Comprehension'
        : promptText.trim() || 'Academic Study Activity';

    const content =
      sourceType === 'pasted'
        ? pastedText
        : sourceType === 'document'
        ? documentText
        : '';

    const questionTypes =
      questionMix === 'mix'
        ? ['multiple_choice', 'true_false', 'multiple_select', 'short_text']
        : [questionMix];

    return { topic, content, questionTypes };
  };

  const handleGenerate = async () => {
    if (sourceType === 'prompt' && !promptText.trim()) {
      addToast({
        type: 'error',
        title: 'Topic Required',
        message: 'Enter an academic topic or learning objectives before generating.',
      });
      return;
    }
    if (sourceType === 'pasted' && !pastedText.trim()) {
      addToast({
        type: 'error',
        title: 'Notes Required',
        message: 'Paste study notes or switch to Topic Prompt mode.',
      });
      return;
    }
    if (sourceType === 'url' && !webUrl.trim()) {
      addToast({
        type: 'error',
        title: 'Webpage URL Required',
        message: 'Enter a public article URL before generating.',
      });
      return;
    }
    if (sourceType === 'youtube' && !youtubeUrl.trim()) {
      addToast({
        type: 'error',
        title: 'Video URL Required',
        message: 'Paste a YouTube lecture URL before generating.',
      });
      return;
    }

    setIsGenerating(true);
    setGenerationStep(1);
    const { topic, content, questionTypes } = resolveSourceInputs();

    const stepTimer = setTimeout(() => setGenerationStep(2), 350);

    try {
      const { ok, status, data } = await apiRequest<{
        success?: boolean;
        error?: string;
        code?: string;
        provider?: string;
        aiDraftReceipt?: string;
        subscription?: OrgSubscription;
        resource?: {
          title?: string;
          description?: string;
          slides?: SlideItem[];
          flashcards?: FlashcardItem[];
          questions?: Question[];
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          sourceType,
          content,
          url:
            sourceType === 'url'
              ? webUrl.trim()
              : sourceType === 'youtube'
              ? youtubeUrl.trim()
              : undefined,
          questionCount,
          difficulty: difficulty.toLowerCase(),
          activityType: outputType,
          questionTypes,
          includeExplanations,
          gradeLevel,
        }),
      });

      clearTimeout(stepTimer);
      setGenerationStep(3);

      if (data?.subscription) {
        updateSubscriptionState(data.subscription);
      } else {
        void refreshAuthSession();
      }

      if (!ok || !data?.resource?.questions?.length) {
        addToast({
          type: 'error',
          title: status === 402 ? 'Plan Limit Consumed' : 'Generation Failed',
          message: data?.error || 'Could not generate questions right now.',
        });
        setIsGenerating(false);
        setGenerationStep(0);
        return;
      }

      setAiDraftReceipt(data.aiDraftReceipt || null);
      setGeneratedTitle(data.resource.title || `${topic} Activity`);
      setGeneratedDescription(
        data.resource.description || `AI-generated ${outputType} on ${topic} (${difficulty}).`
      );
      setGeneratedSlides(data.resource.slides || []);
      setGeneratedFlashcards(data.resource.flashcards || []);
      setGeneratedQuestions(data.resource.questions);
      addToast({
        type: 'success',
        title: 'AI Draft Ready',
        message: `${data.resource.questions.length} calibrated item(s) generated via ${
          data.provider === 'gemini'
            ? 'Google Gemini'
            : data.provider === 'openai'
            ? 'OpenAI'
            : 'Academic AI Engine'
        }.`,
      });
    } catch {
      addToast({
        type: 'error',
        title: 'Network Error',
        message: 'Could not reach the AI generation service.',
      });
    } finally {
      clearTimeout(stepTimer);
      setIsGenerating(false);
      setGenerationStep(0);
    }
  };

  const handleRegenerateQuestion = async (q: Question) => {
    setRegeneratingId(q.id);
    const { topic, content } = resolveSourceInputs();
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        question?: Question;
      }>('/api/ai/regenerate-question', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          content,
          existingQuestion: q,
          difficulty: difficulty.toLowerCase(),
          questionType: q.type,
        }),
      });
      if (ok && data?.question) {
        setGeneratedQuestions((prev) =>
          prev?.map((item) => (item.id === q.id ? { ...data.question!, id: q.id } : item)) || null
        );
        addToast({ type: 'success', title: 'Item Regenerated', message: 'Generated a fresh question variant.' });
      }
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleSaveAndAutomate = async (mode: 'draft' | 'publish' | 'assign' | 'host') => {
    if (!generatedQuestions || !currentUser) return;
    setIsAutomating(true);
    try {
      const status = mode === 'draft' ? 'draft' : 'published';
      const newRes = await addResource({
        title: generatedTitle || promptText || 'AI Generated Study Activity',
        description:
          generatedDescription ||
          `AI-generated ${outputType} for ${gradeLevel} (${difficulty} difficulty).`,
        type: outputType,
        ownerId: currentUser.id,
        ownerName: currentUser.name,
        organizationId: currentUser.organizationId,
        classId: autoAssignClassId || undefined,
        visibility: autoAssignClassId ? 'class' : 'org',
        status,
        tags: ['AI Generated', difficulty, outputType.toUpperCase()],
        estimatedMinutes: Math.max(5, Math.ceil(generatedQuestions.length * 1.8)),
        slides: generatedSlides,
        flashcards: generatedFlashcards,
        questions: generatedQuestions,
        aiDraftReceipt: aiDraftReceipt || undefined,
      });

      if (!newRes) return;
      setAiDraftReceipt(null);
      await queryClient.invalidateQueries({ queryKey: ['resources'] });

      if (mode === 'host') {
        const session = await createSession(newRes.id, 'live_instructor', {
          shuffleQuestions: false,
          timerMultiplier: 1,
        });
        navigate(`/host/${session.joinCode || session.id}`);
        return;
      }

      if (mode === 'assign' && autoAssignClassId) {
        const result = await createAssignment({
          resourceId: newRes.id,
          classId: autoAssignClassId,
          dueDate: new Date(autoDueDate).toISOString(),
          mandatory: true,
          passingScorePercent: 70,
        });
        await queryClient.invalidateQueries({ queryKey: ['assignments'] });
        addToast({
          type: 'success',
          title: 'Published & Auto-Assigned!',
          message: `Created "${newRes.title}" and assigned to ${result?.assignedCount ?? 0} enrolled student(s).`,
        });
        navigate('/teacher/assignments');
        return;
      }

      navigate(`/teacher/editor/${newRes.id}`);
    } finally {
      setIsAutomating(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title="AI Content & Automation Studio"
          subtitle="Generate quizzes, lessons, flashcards, and auto-assign or host in one workflow."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-4xl mx-auto space-y-8">
            {isPlanExhausted && subscription && !generatedQuestions && (
              <div className="p-6 rounded-3xl bg-rose-50 border-2 border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-black text-rose-950">
                      AI Quiz Quota Consumed ({subscription.usage?.quizzes}/{subscription.limits?.quizzes})
                    </h3>
                    <p className="text-xs text-rose-800 mt-0.5">
                      Your plan limit is exhausted and AI Studio generation is locked. Renew or upgrade your plan to generate more quizzes.
                    </p>
                  </div>
                </div>
                <Link
                  to="/teacher/billing"
                  className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shrink-0 text-center"
                >
                  Buy Plan Again
                </Link>
              </div>
            )}

            {/* Hero Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#3D172D] via-[#4F1A3A] to-[#2B1020] text-white p-6 sm:p-8 shadow-xl">
              <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF319F]/30 text-[#FFC48A] text-xs font-bold uppercase tracking-wider mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                    <span>Academic AI Quiz Studio</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Generate &amp; Automate Teaching Content
                  </h2>
                  <p className="text-xs sm:text-sm text-[#FFC48A]/90 mt-1 max-w-xl">
                    Turn a syllabus topic, study notes, webpage, or uploaded handout into quizzes, lessons, flashcards, or live classroom sessions.
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/10 border border-white/20 text-xs font-bold">
                  <Zap className="w-4 h-4 text-[#FF319F]" />
                  <span>{aiStatus?.engineLabel || 'Academic AI Engine'}</span>
                </div>
              </div>
            </div>

            {/* Ingestion & Config Form */}
            {!generatedQuestions && !isGenerating && (
              <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-sm p-6 sm:p-8 space-y-7">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-3">
                    1. Select Knowledge Source
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { id: 'prompt', label: 'Topic Prompt', icon: <Sparkles className="w-4 h-4" /> },
                      { id: 'pasted', label: 'Lecture Notes', icon: <FileText className="w-4 h-4" /> },
                      { id: 'document', label: 'Upload File', icon: <UploadCloud className="w-4 h-4" /> },
                      { id: 'url', label: 'Article URL', icon: <Globe className="w-4 h-4" /> },
                      { id: 'youtube', label: 'Video Topic', icon: <Video className="w-4 h-4" /> },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSourceType(tab.id as typeof sourceType)}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                          sourceType === tab.id
                            ? 'border-[#FF319F] bg-[#FFF8F4] text-[#FF319F] shadow-xs'
                            : 'border-[#E8DDE4] text-[#756873] hover:bg-[#F5EFF2]'
                        }`}
                      >
                        <div className="mb-1">{tab.icon}</div>
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Source Input Area */}
                <div className="p-4 rounded-2xl bg-[#F5EFF2]/60 border border-[#E8DDE4] space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                      Course / Chapter Topic Title
                    </label>
                    <input
                      type="text"
                      value={promptText}
                      onChange={(e) => setPromptText(e.target.value)}
                      placeholder="e.g. Newton's Laws of Motion, Organic Chemistry Functional Groups, Binary Search Trees..."
                      className="w-full px-4 py-3 rounded-xl bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F]"
                    />
                  </div>

                  {sourceType === 'document' && (
                    <div className="text-center py-5 border-2 border-dashed border-[#E8DDE4] rounded-2xl bg-white p-4">
                      <UploadCloud className="w-9 h-9 text-[#FF319F] mx-auto mb-2" />
                      <p className="text-xs font-bold text-[#3D172D]">
                        {uploadedFileName || 'Upload study guide, lecture notes (.txt, .md, .csv, .pdf)'}
                      </p>
                      <p className="text-[11px] text-[#756873] mt-1">
                        Text is extracted locally and sent to the AI engine to craft source-grounded questions.
                      </p>
                      <label className="mt-3 inline-block px-4 py-2 rounded-full text-xs font-bold bg-[#3D172D] text-white hover:bg-[#FF319F] hover:text-[#3D172D] cursor-pointer transition-colors">
                        Choose File
                        <input
                          type="file"
                          onChange={handleFileUpload}
                          accept=".txt,.md,.csv,.json,.html,.pdf,.doc,.docx"
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {sourceType === 'url' && (
                    <div>
                      <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                        Public Educational Webpage URL
                      </label>
                      <input
                        type="url"
                        value={webUrl}
                        onChange={(e) => setWebUrl(e.target.value)}
                        placeholder="https://en.wikipedia.org/wiki/Cellular_respiration"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F]"
                      />
                    </div>
                  )}

                  {sourceType === 'youtube' && (
                    <div>
                      <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                        Video URL or Lecture Summary
                      </label>
                      <input
                        type="url"
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] focus:outline-none focus:border-[#FF319F]"
                      />
                    </div>
                  )}

                  {sourceType === 'pasted' && (
                    <div>
                      <label className="block text-xs font-bold text-[#3D172D] mb-1.5">
                        Paste Textbook Passage, Definitions, or Study Notes
                      </label>
                      <textarea
                        rows={5}
                        value={pastedText}
                        onChange={(e) => setPastedText(e.target.value)}
                        placeholder="Paste chapter definitions or key concepts here (e.g. 'Mitochondria is the organelle that generates ATP through cellular respiration...')"
                        className="w-full p-3 rounded-xl bg-white border border-[#E8DDE4] text-xs font-medium text-[#21151E] focus:outline-none focus:border-[#FF319F]"
                      />
                    </div>
                  )}
                </div>

                {/* 2. Format & Parameters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-2">
                      Activity Format
                    </label>
                    <select
                      value={outputType}
                      onChange={(e) => setOutputType(e.target.value as ResourceType)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
                    >
                      <option value="quiz">Scored Quiz</option>
                      <option value="lesson">Guided Lesson (Slides + Quiz)</option>
                      <option value="flashcards">Flashcard Study Deck</option>
                      <option value="worksheet">Practice Worksheet</option>
                      <option value="presentation">Slide Presentation</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-2">
                      Question Mix
                    </label>
                    <select
                      value={questionMix}
                      onChange={(e) => setQuestionMix(e.target.value as typeof questionMix)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
                    >
                      <option value="mix">Smart Mix (MCQ + T/F + Multi + Short)</option>
                      <option value="multiple_choice">Multiple Choice Only</option>
                      <option value="true_false">True / False</option>
                      <option value="short_text">Short Text Recall</option>
                      <option value="fill_blank">Fill in the Blank</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-2">
                      Item Count
                    </label>
                    <select
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
                    >
                      <option value={3}>3 Items (Exit Ticket)</option>
                      <option value={5}>5 Items (Class Check)</option>
                      <option value={8}>8 Items (Unit Practice)</option>
                      <option value={10}>10 Items (Chapter Exam)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-2">
                      Difficulty
                    </label>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
                    >
                      <option value="Foundational">Foundational (Intro)</option>
                      <option value="Intermediate">Intermediate (Standard)</option>
                      <option value="Advanced">Advanced (Honors / AP)</option>
                    </select>
                  </div>
                </div>

                {/* Grade & Explanations */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A]/60 text-xs">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="explToggle"
                      checked={includeExplanations}
                      onChange={(e) => setIncludeExplanations(e.target.checked)}
                      className="rounded accent-[#FF319F]"
                    />
                    <label htmlFor="explToggle" className="font-semibold text-[#3D172D] cursor-pointer">
                      Include step-by-step explanations for student review
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="font-bold text-[#3D172D] shrink-0">Level:</label>
                    <input
                      type="text"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-sm font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30 hover:scale-105 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4 text-[#3D172D]" />
                    <span>Generate with AI</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* In-Flight Progress */}
            {isGenerating && (
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-8 sm:p-12 text-center shadow-xl space-y-6 animate-in fade-in">
                <div className="relative w-16 h-16 mx-auto">
                  <div className="absolute inset-0 rounded-full border-4 border-[#F5EFF2] border-t-[#FF319F] animate-spin" />
                  <Sparkles className="w-7 h-7 text-[#FF319F] absolute inset-0 m-auto" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-extrabold text-[#3D172D]">
                    {generationStep === 1 && 'Reading Knowledge Source & Key Terms...'}
                    {generationStep === 2 && 'Drafting Calibrated Questions & Answer Keys...'}
                    {generationStep >= 3 && 'Validating Academic Formats & Explanations...'}
                  </h3>
                  <p className="text-xs text-[#756873]">
                    Generating structured Quizbee questions ready for live classes or homework.
                  </p>
                </div>
              </div>
            )}

            {/* Generated Review & Automated Workflow Screen */}
            {generatedQuestions && (
              <div className="space-y-6 animate-in fade-in">
                <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800">
                        AI Draft Ready
                      </span>
                      <span className="text-[11px] font-bold text-[#756873] uppercase">{outputType}</span>
                    </div>
                    <input
                      type="text"
                      value={generatedTitle}
                      onChange={(e) => setGeneratedTitle(e.target.value)}
                      className="text-base font-extrabold text-[#3D172D] w-full bg-transparent border-b border-transparent focus:border-[#FF319F] focus:outline-none"
                    />
                    <p className="text-xs text-[#756873] mt-0.5">
                      {generatedQuestions.length} question(s)
                      {generatedSlides.length > 0 ? ` • ${generatedSlides.length} slide(s)` : ''}
                      {generatedFlashcards.length > 0 ? ` • ${generatedFlashcards.length} flashcard(s)` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setGeneratedQuestions(null)}
                      className="px-4 py-2 rounded-full text-xs font-bold text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] cursor-pointer"
                    >
                      Start Over
                    </button>
                    <button
                      type="button"
                      disabled={isAutomating}
                      onClick={() => void handleSaveAndAutomate('draft')}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#3D172D]" />
                      <span>Open in Studio Editor</span>
                    </button>
                  </div>
                </div>

                {/* Generated Slides & Flashcards Preview */}
                {generatedSlides.length > 0 && (
                  <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-[#3D172D] flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-[#FF319F]" />
                      <span>Generated Teaching Slides ({generatedSlides.length})</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {generatedSlides.map((slide, sIdx) => (
                        <div key={slide.id} className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] text-xs space-y-1.5">
                          <p className="font-extrabold text-[#3D172D]">
                            Slide {sIdx + 1}: {slide.title}
                          </p>
                          <p className="text-[#756873] whitespace-pre-line">{slide.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {generatedFlashcards.length > 0 && (
                  <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-[#3D172D] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#FF319F]" />
                      <span>Generated Flashcard Deck ({generatedFlashcards.length})</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {generatedFlashcards.map((fc) => (
                        <div key={fc.id} className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] text-xs space-y-1">
                          <p className="font-bold text-[#3D172D]">{fc.front}</p>
                          <p className="text-[#756873]">{fc.back}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Generated Questions */}
                <div className="space-y-4">
                  {generatedQuestions.map((q, idx) => (
                    <div key={q.id} className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-[#3D172D] text-white text-xs font-extrabold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-[#FF319F] uppercase">
                            {q.type.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={regeneratingId === q.id}
                          onClick={() => void handleRegenerateQuestion(q)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-[#756873] hover:text-[#FF319F] hover:bg-[#FFF8F4] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${regeneratingId === q.id ? 'animate-spin' : ''}`} />
                          <span>{regeneratingId === q.id ? 'Regenerating...' : 'Regenerate Item'}</span>
                        </button>
                      </div>

                      <p className="text-sm font-bold text-[#21151E]">{q.prompt}</p>

                      {q.options && q.options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => (
                            <div
                              key={opt.id}
                              className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                                opt.isCorrect
                                  ? 'border-emerald-400 bg-emerald-50/60 text-emerald-950 font-bold'
                                  : 'border-[#E8DDE4] text-[#756873]'
                              }`}
                            >
                              {opt.isCorrect && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                              <span>{opt.text}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {(!q.options || q.options.length === 0) && q.answerKey && (
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                          Accepted Answer:{' '}
                          {Array.isArray(q.answerKey.acceptedAnswers)
                            ? q.answerKey.acceptedAnswers.join(', ')
                            : Array.isArray(q.answerKey.acceptedPerBlank)
                            ? q.answerKey.acceptedPerBlank.map((arr: string[]) => arr.join('/')).join(' | ')
                            : 'Auto-graded'}
                        </div>
                      )}

                      {q.explanation && (
                        <div className="p-3 rounded-xl bg-[#F5EFF2] text-[11px] text-[#756873]">
                          <span className="font-bold text-[#3D172D]">Explanation: </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Automated Publishing & Delivery Bar */}
                <div className="p-6 rounded-3xl bg-[#3D172D] text-white space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-white">Automate Delivery &amp; Launch</h4>
                      <p className="text-xs text-[#FFC48A]/85">
                        Publish immediately to launch a live QR quiz room or auto-assign to a class roster.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={isAutomating}
                        onClick={() => void handleSaveAndAutomate('publish')}
                        className="px-4 py-2.5 rounded-full text-xs font-bold bg-white/10 text-white hover:bg-white/20 border border-white/20 cursor-pointer disabled:opacity-50"
                      >
                        Save &amp; Publish
                      </button>

                      {canHost && (
                        <button
                          type="button"
                          disabled={isAutomating}
                          onClick={() => void handleSaveAndAutomate('host')}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FFC48A] hover:bg-amber-300 cursor-pointer disabled:opacity-50"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          <span>Publish &amp; Host Live</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {canAssign && classes.length > 0 && (
                    <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Users className="w-4 h-4 text-[#FFC48A]" />
                        <span className="font-bold text-[#FFC48A]">Auto-Assign to Class:</span>
                        <select
                          value={autoAssignClassId}
                          onChange={(e) => setAutoAssignClassId(e.target.value)}
                          className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/25 text-white text-xs font-semibold"
                        >
                          <option value="" className="text-black">Select class...</option>
                          {classes.map((c) => (
                            <option key={c.id} value={c.id} className="text-black">
                              {c.name} ({c.roster.length} students)
                            </option>
                          ))}
                        </select>
                        <input
                          type="date"
                          value={autoDueDate}
                          onChange={(e) => setAutoDueDate(e.target.value)}
                          className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/25 text-white text-xs font-semibold"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={!autoAssignClassId || isAutomating}
                        onClick={() => void handleSaveAndAutomate('assign')}
                        className="px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] cursor-pointer disabled:opacity-40"
                      >
                        Auto-Publish &amp; Assign Class
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
