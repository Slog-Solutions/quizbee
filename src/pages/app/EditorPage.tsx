import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Question, QuestionType, QuestionOption } from '../../types';
import { AssignModal } from '../../components/app/AssignModal';
import {
  ArrowLeft,
  Save,
  CheckCircle,
  Eye,
  Send,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Clock,
  Award,
  Sparkles,
  HelpCircle,
  BookOpen,
  Image,
  Check,
  X,
  Shuffle,
  AlignLeft,
  Settings2,
  Play,
} from 'lucide-react';

export const EditorPage: React.FC = () => {
  const { resourceId } = useParams<{ resourceId: string }>();
  const { getResource, updateResource, addToast } = useQuizbee();
  const navigate = useNavigate();

  const resource = getResource(resourceId || '');

  const [title, setTitle] = useState(resource?.title || '');
  const [description, setDescription] = useState(resource?.description || '');
  const [questions, setQuestions] = useState<Question[]>(resource?.questions || []);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string>('Just now');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  // Sync state if resource changes
  useEffect(() => {
    if (resource) {
      setTitle(resource.title);
      setDescription(resource.description);
      setQuestions(resource.questions);
    }
  }, [resource?.id]);

  // Autosave simulator
  useEffect(() => {
    if (!resource) return;
    const timer = setTimeout(() => {
      setIsSaving(true);
      updateResource(resource.id, {
        title,
        description,
        questions,
      });
      setTimeout(() => {
        setIsSaving(false);
        setLastSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }, 400);
    }, 1000);

    return () => clearTimeout(timer);
  }, [title, description, questions]);

  if (!resource) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] p-6">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDE4] text-center max-w-md shadow-xl">
          <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#3D172D] mb-2">Resource Not Found</h2>
          <p className="text-xs text-[#756873] mb-6">
            The resource you are trying to edit does not exist or was deleted.
          </p>
          <Link
            to="/trainer/library"
            className="px-6 py-2.5 rounded-full text-xs font-bold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
          >
            Return to Library
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion: Question | undefined = questions[selectedIndex];

  // Question manipulation helpers
  const handleAddQuestion = (type: QuestionType = 'multiple_choice') => {
    const newQ: Question = {
      id: 'q_' + Math.random().toString(36).substring(2, 9),
      type,
      prompt: type === 'slide' ? 'New Instructional Slide' : 'Type your question prompt here...',
      points: type === 'slide' || type === 'poll' ? 0 : 100,
      timeLimitSeconds: type === 'slide' ? 0 : 30,
      explanation: 'Explanation for why this is the correct answer.',
      slideContent: type === 'slide' ? '### New Slide Title\n\nAdd your key learning points here.' : undefined,
      options:
        type === 'true_false'
          ? [
              { id: 'opt_1', text: 'True', isCorrect: true },
              { id: 'opt_2', text: 'False', isCorrect: false },
            ]
          : type === 'matching'
          ? [
              { id: 'opt_1', text: 'Term A', matchTarget: 'Definition A' },
              { id: 'opt_2', text: 'Term B', matchTarget: 'Definition B' },
            ]
          : type === 'slide'
          ? []
          : [
              { id: 'opt_1', text: 'Option 1 (Correct Answer)', isCorrect: true },
              { id: 'opt_2', text: 'Option 2', isCorrect: false },
              { id: 'opt_3', text: 'Option 3', isCorrect: false },
              { id: 'opt_4', text: 'Option 4', isCorrect: false },
            ],
    };

    setQuestions((prev) => [...prev, newQ]);
    setSelectedIndex(questions.length);
  };

  const handleDuplicateQuestion = (idx: number) => {
    const target = questions[idx];
    const clone: Question = {
      ...target,
      id: 'q_' + Math.random().toString(36).substring(2, 9),
      prompt: `${target.prompt} (Copy)`,
      options: target.options.map((o) => ({ ...o, id: 'opt_' + Math.random().toString(36).substring(2, 9) })),
    };
    const updated = [...questions];
    updated.splice(idx + 1, 0, clone);
    setQuestions(updated);
    setSelectedIndex(idx + 1);
  };

  const handleDeleteQuestion = (idx: number) => {
    if (questions.length <= 1) {
      addToast({ type: 'warning', title: 'Cannot Delete', message: 'A learning resource must have at least one question or slide.' });
      return;
    }
    const updated = questions.filter((_, i) => i !== idx);
    setQuestions(updated);
    setSelectedIndex(Math.max(0, idx - 1));
  };

  const handleMoveQuestion = (idx: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && idx === 0) || (direction === 'down' && idx === questions.length - 1)) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    const updated = [...questions];
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;
    setQuestions(updated);
    setSelectedIndex(targetIdx);
  };

  const handleUpdateCurrentQuestion = (updates: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === selectedIndex ? { ...q, ...updates } : q))
    );
  };

  const handleOptionTextChange = (optionId: string, text: string) => {
    if (!currentQuestion) return;
    const updatedOptions = currentQuestion.options.map((o) =>
      o.id === optionId ? { ...o, text } : o
    );
    handleUpdateCurrentQuestion({ options: updatedOptions });
  };

  const handleToggleCorrectOption = (optionId: string) => {
    if (!currentQuestion) return;
    if (currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'true_false') {
      const updatedOptions = currentQuestion.options.map((o) => ({
        ...o,
        isCorrect: o.id === optionId,
      }));
      handleUpdateCurrentQuestion({ options: updatedOptions });
    } else if (currentQuestion.type === 'multiple_select') {
      const updatedOptions = currentQuestion.options.map((o) =>
        o.id === optionId ? { ...o, isCorrect: !o.isCorrect } : o
      );
      handleUpdateCurrentQuestion({ options: updatedOptions });
    }
  };

  const handleAddOption = () => {
    if (!currentQuestion) return;
    const newOpt: QuestionOption = {
      id: 'opt_' + Math.random().toString(36).substring(2, 9),
      text: `Option ${currentQuestion.options.length + 1}`,
      isCorrect: false,
    };
    handleUpdateCurrentQuestion({ options: [...currentQuestion.options, newOpt] });
  };

  const handleDeleteOption = (optionId: string) => {
    if (!currentQuestion) return;
    if (currentQuestion.options.length <= 2) {
      addToast({ type: 'warning', title: 'Minimum 2 Options', message: 'Questions must have at least 2 choices.' });
      return;
    }
    const updated = currentQuestion.options.filter((o) => o.id !== optionId);
    handleUpdateCurrentQuestion({ options: updated });
  };

  const handlePublish = () => {
    updateResource(resource.id, {
      title,
      description,
      questions,
      status: 'published',
    });
    addToast({
      type: 'success',
      title: 'Published Successfully!',
      message: `"${title}" is now active in your organization library.`,
    });
  };

  const questionTypeLabels: Record<QuestionType, string> = {
    multiple_choice: 'Multiple Choice',
    multiple_select: 'Multiple Select (Checkboxes)',
    true_false: 'True / False',
    short_text: 'Short Text / Fill in Blank',
    poll: 'Opinion Poll',
    word_cloud: 'Word Cloud',
    reorder: 'Sequence Reorder',
    matching: 'Matching Pairs',
    categorize: 'Categorization',
    slide: 'Content Slide Block',
  };

  return (
    <div className="h-screen flex flex-col bg-[#FFF8F4] overflow-hidden">
      {/* Top Editor Header */}
      <header className="h-16 bg-white border-b border-[#E8DDE4] px-4 sm:px-6 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Link
            to="/trainer/library"
            className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors shrink-0"
            title="Back to Library"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="flex-1 min-w-0 max-w-xl">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled Learning Activity..."
              className="text-base sm:text-lg font-extrabold text-[#3D172D] bg-transparent border-b border-transparent hover:border-[#E8DDE4] focus:border-[#FF319F] focus:outline-none w-full px-1 py-0.5 rounded transition-all truncate"
            />
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#756873] shrink-0">
            {isSaving ? (
              <span className="flex items-center gap-1.5 text-amber-600 font-medium">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                Autosaving...
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-emerald-600 font-medium">
                <CheckCircle className="w-3.5 h-3.5" />
                Saved ({lastSaved})
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Preview Button */}
          <button
            onClick={() => setPreviewOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-[#3D172D] bg-[#F5EFF2] hover:bg-[#E8DDE4] transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#FF319F]" />
            <span>Learner Preview</span>
          </button>

          {/* Publish Button */}
          <button
            onClick={handlePublish}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-[#3D172D] bg-white border border-[#3D172D] hover:bg-[#F5EFF2] transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Publish</span>
          </button>

          {/* Assign / Launch Button */}
          <button
            onClick={() => setAssignModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm shadow-[#FF319F]/20 hover:scale-105 transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#3D172D]" />
            <span>Assign / Host</span>
          </button>
        </div>
      </header>

      {/* 3-Column Studio Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Questions List / Thumbnails */}
        <div className="w-64 bg-white border-r border-[#E8DDE4] flex flex-col shrink-0">
          <div className="p-3 border-b border-[#F5EFF2] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#756873]">
              Items ({questions.length})
            </span>
            <button
              onClick={() => handleAddQuestion('multiple_choice')}
              className="p-1.5 rounded-lg bg-[#FFF8F4] text-[#FF319F] border border-[#FF319F]/30 hover:bg-[#FF319F]/20 transition-colors"
              title="Add Question"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {questions.map((q, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={q.id}
                  onClick={() => setSelectedIndex(idx)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all relative group ${
                    isSelected
                      ? 'border-[#FF319F] bg-[#FFF8F4] ring-2 ring-[#FF319F]/20'
                      : 'border-[#E8DDE4] hover:bg-[#F5EFF2]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-extrabold text-[#3D172D]">#{idx + 1}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-white border border-[#E8DDE4] text-[#756873]">
                      {q.type === 'slide' ? 'Slide' : `${q.points} pts`}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#21151E] truncate mb-2">
                    {q.prompt || 'Untitled Item'}
                  </p>

                  {/* Hover Controls */}
                  <div className="flex items-center justify-between pt-1 border-t border-[#E8DDE4]/60 text-[#756873]">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveQuestion(idx, 'up');
                        }}
                        disabled={idx === 0}
                        className="p-1 hover:text-[#3D172D] disabled:opacity-20"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveQuestion(idx, 'down');
                        }}
                        disabled={idx === questions.length - 1}
                        className="p-1 hover:text-[#3D172D] disabled:opacity-20"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateQuestion(idx);
                        }}
                        className="p-1 hover:text-[#FF319F]"
                        title="Duplicate"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteQuestion(idx);
                        }}
                        className="p-1 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Item Bottom Trigger */}
          <div className="p-3 border-t border-[#F5EFF2]">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => handleAddQuestion('multiple_choice')}
                className="px-2.5 py-2 rounded-xl text-[11px] font-bold text-[#3D172D] bg-[#F5EFF2] hover:bg-[#E8DDE4] flex items-center justify-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3 text-[#FF319F]" />
                <span>+ Question</span>
              </button>
              <button
                onClick={() => handleAddQuestion('slide')}
                className="px-2.5 py-2 rounded-xl text-[11px] font-bold text-[#3D172D] bg-[#F5EFF2] hover:bg-[#E8DDE4] flex items-center justify-center gap-1 transition-colors"
              >
                <BookOpen className="w-3 h-3 text-indigo-600" />
                <span>+ Slide</span>
              </button>
            </div>
          </div>
        </div>

        {/* Center Column: Interactive Canvas */}
        <div className="flex-1 bg-[#FFF8F4] overflow-y-auto p-6 sm:p-8 flex flex-col items-center">
          {currentQuestion && (
            <div className="max-w-3xl w-full bg-white rounded-3xl border border-[#E8DDE4] shadow-sm p-6 sm:p-8 space-y-6">
              {/* Question Header & Prompt Box */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#FF319F]/15 text-[#FF319F]">
                      Question #{selectedIndex + 1}
                    </span>
                    <span className="text-xs text-[#756873] font-medium">
                      {questionTypeLabels[currentQuestion.type]}
                    </span>
                  </div>
                  {currentQuestion.type !== 'slide' && (
                    <span className="text-xs font-bold text-[#756873]">
                      Click choice checkmark to set correct answer
                    </span>
                  )}
                </div>

                <textarea
                  value={currentQuestion.prompt}
                  onChange={(e) => handleUpdateCurrentQuestion({ prompt: e.target.value })}
                  placeholder="Enter your question prompt or title here..."
                  rows={3}
                  className="w-full text-base sm:text-lg font-bold text-[#21151E] p-4 rounded-2xl bg-[#F5EFF2]/50 border border-[#E8DDE4] focus:outline-none focus:border-[#FF319F] focus:bg-white transition-all resize-none"
                />
              </div>

              {/* Dynamic Answer Options / Slide Content based on Question Type */}
              {currentQuestion.type === 'slide' ? (
                /* Slide Content Markdown Editor */
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D]">
                    Slide Instructional Content (Markdown & Media)
                  </label>
                  <textarea
                    value={currentQuestion.slideContent || ''}
                    onChange={(e) => handleUpdateCurrentQuestion({ slideContent: e.target.value })}
                    rows={8}
                    placeholder="Enter slide content with markdown, bullet points, headers..."
                    className="w-full p-4 text-xs font-mono rounded-2xl bg-[#F5EFF2] border border-[#E8DDE4] focus:outline-none focus:border-[#FF319F] focus:bg-white"
                  />
                  <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A]">
                    <p className="text-[11px] font-bold text-[#756873] mb-2 uppercase">Slide Preview:</p>
                    <div className="prose text-xs text-[#21151E] whitespace-pre-wrap">
                      {currentQuestion.slideContent || 'No content added yet.'}
                    </div>
                  </div>
                </div>
              ) : currentQuestion.type === 'true_false' ? (
                /* True / False Options */
                <div className="grid grid-cols-2 gap-4">
                  {currentQuestion.options.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => handleToggleCorrectOption(opt.id)}
                      className={`p-6 rounded-2xl border text-center font-bold text-lg transition-all ${
                        opt.isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/30'
                          : 'border-[#E8DDE4] bg-white text-[#756873] hover:bg-[#F5EFF2]'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-2">
                        {opt.isCorrect && <Check className="w-5 h-5 text-emerald-600" />}
                        <span>{opt.text}</span>
                      </div>
                      <span className="text-[10px] font-normal block mt-1">
                        {opt.isCorrect ? 'Correct Answer' : 'Incorrect'}
                      </span>
                    </button>
                  ))}
                </div>
              ) : currentQuestion.type === 'matching' ? (
                /* Matching Pairs Editor */
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D]">
                    Matching Pairs (Left Prompt ↔ Right Match Target)
                  </label>
                  {currentQuestion.options.map((opt, oIdx) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt.text}
                        onChange={(e) => handleOptionTextChange(opt.id, e.target.value)}
                        placeholder={`Term ${oIdx + 1}`}
                        className="flex-1 p-3 text-xs font-medium rounded-xl border border-[#E8DDE4] bg-[#F5EFF2] focus:bg-white focus:border-[#FF319F]"
                      />
                      <span className="text-xs font-bold text-[#FF319F]">↔</span>
                      <input
                        type="text"
                        value={opt.matchTarget || ''}
                        onChange={(e) => {
                          const updated = currentQuestion.options.map((o) =>
                            o.id === opt.id ? { ...o, matchTarget: e.target.value } : o
                          );
                          handleUpdateCurrentQuestion({ options: updated });
                        }}
                        placeholder={`Matching Definition ${oIdx + 1}`}
                        className="flex-1 p-3 text-xs font-medium rounded-xl border border-[#E8DDE4] bg-[#F5EFF2] focus:bg-white focus:border-[#FF319F]"
                      />
                      <button
                        onClick={() => handleDeleteOption(opt.id)}
                        className="p-2 text-[#756873] hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={handleAddOption}
                    className="text-xs font-bold text-[#FF319F] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Pair</span>
                  </button>
                </div>
              ) : (
                /* Multiple Choice, Multiple Select, Poll Options */
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQuestion.options.map((opt, oIdx) => {
                      const colors = [
                        'border-l-4 border-l-rose-500',
                        'border-l-4 border-l-blue-500',
                        'border-l-4 border-l-amber-500',
                        'border-l-4 border-l-emerald-500',
                      ];
                      const borderClass = colors[oIdx % colors.length];

                      return (
                        <div
                          key={opt.id}
                          className={`p-3 rounded-2xl border bg-white flex items-center gap-2.5 transition-all ${borderClass} ${
                            opt.isCorrect
                              ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20'
                              : 'border-[#E8DDE4]'
                          }`}
                        >
                          {/* Correct Toggle Button */}
                          {currentQuestion.type !== 'poll' && currentQuestion.type !== 'word_cloud' && (
                            <button
                              onClick={() => handleToggleCorrectOption(opt.id)}
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                                opt.isCorrect
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-[#E8DDE4] text-transparent hover:border-emerald-400'
                              }`}
                              title={opt.isCorrect ? 'Correct Answer' : 'Mark as Correct'}
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </button>
                          )}

                          {/* Option Input */}
                          <input
                            type="text"
                            value={opt.text}
                            onChange={(e) => handleOptionTextChange(opt.id, e.target.value)}
                            placeholder={`Option ${oIdx + 1}`}
                            className="flex-1 text-xs font-semibold text-[#21151E] bg-transparent focus:outline-none"
                          />

                          {/* Delete Option */}
                          <button
                            onClick={() => handleDeleteOption(opt.id)}
                            className="p-1 text-[#756873] hover:text-rose-600 rounded transition-colors"
                            title="Remove choice"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {currentQuestion.options.length < 6 && (
                    <button
                      onClick={handleAddOption}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#FF319F] bg-[#FFF8F4] border border-[#FF319F]/30 hover:bg-[#FF319F]/20 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Another Option</span>
                    </button>
                  )}
                </div>
              )}

              {/* Explanation Field */}
              {currentQuestion.type !== 'slide' && (
                <div className="pt-4 border-t border-[#E8DDE4]/60">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#3D172D] mb-1.5">
                    Answer Explanation (Shown to learners after submission)
                  </label>
                  <textarea
                    value={currentQuestion.explanation || ''}
                    onChange={(e) => handleUpdateCurrentQuestion({ explanation: e.target.value })}
                    placeholder="Explain why the correct answer is right and why distractors are wrong..."
                    rows={2}
                    className="w-full p-3 text-xs rounded-xl bg-[#F5EFF2] border border-[#E8DDE4] focus:outline-none focus:border-[#FF319F] focus:bg-white"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Question Properties & Settings */}
        <div className="w-72 bg-white border-l border-[#E8DDE4] flex flex-col shrink-0 p-5 space-y-6 overflow-y-auto">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Settings2 className="w-4 h-4 text-[#FF319F]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3D172D]">
                Item Settings
              </h3>
            </div>

            {/* Type Selector */}
            <div className="space-y-1 mb-4">
              <label className="block text-[11px] font-bold text-[#756873]">Question Type</label>
              <select
                value={currentQuestion?.type || 'multiple_choice'}
                onChange={(e) => {
                  const newType = e.target.value as QuestionType;
                  handleUpdateCurrentQuestion({
                    type: newType,
                    points: newType === 'slide' || newType === 'poll' ? 0 : 100,
                    timeLimitSeconds: newType === 'slide' ? 0 : 30,
                  });
                }}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-[#F5EFF2] focus:bg-white focus:border-[#FF319F]"
              >
                <option value="multiple_choice">Multiple Choice (Single)</option>
                <option value="multiple_select">Multiple Select (Checkboxes)</option>
                <option value="true_false">True / False</option>
                <option value="short_text">Short Text / Fill Blank</option>
                <option value="poll">Opinion Poll</option>
                <option value="word_cloud">Word Cloud</option>
                <option value="matching">Matching Pairs</option>
                <option value="slide">Instructional Slide Block</option>
              </select>
            </div>

            {/* Time Limit */}
            {currentQuestion?.type !== 'slide' && (
              <div className="space-y-1 mb-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#756873]">
                  <Clock className="w-3 h-3 text-[#FF319F]" />
                  <span>Time Limit</span>
                </div>
                <select
                  value={currentQuestion?.timeLimitSeconds ?? 30}
                  onChange={(e) => handleUpdateCurrentQuestion({ timeLimitSeconds: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-[#F5EFF2] focus:bg-white focus:border-[#FF319F]"
                >
                  <option value={10}>10 Seconds (Speed sprint)</option>
                  <option value={20}>20 Seconds</option>
                  <option value={30}>30 Seconds (Standard)</option>
                  <option value={45}>45 Seconds</option>
                  <option value={60}>1 Minute</option>
                  <option value={120}>2 Minutes (Complex)</option>
                  <option value={0}>No Limit (Unlimited)</option>
                </select>
              </div>
            )}

            {/* Points Value */}
            {currentQuestion?.type !== 'slide' && currentQuestion?.type !== 'poll' && (
              <div className="space-y-1 mb-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#756873]">
                  <Award className="w-3 h-3 text-emerald-600" />
                  <span>Points Value</span>
                </div>
                <select
                  value={currentQuestion?.points ?? 100}
                  onChange={(e) => handleUpdateCurrentQuestion({ points: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4] bg-[#F5EFF2] focus:bg-white focus:border-[#FF319F]"
                >
                  <option value={50}>50 Points</option>
                  <option value={100}>100 Points (Standard)</option>
                  <option value={150}>150 Points</option>
                  <option value={200}>200 Points (Bonus)</option>
                </select>
              </div>
            )}
          </div>

          {/* Quick AI Refine prompt */}
          <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D172D]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
              <span>AI Question Refiner</span>
            </div>
            <p className="text-[11px] text-[#756873]">
              Need more realistic corporate distractors or clearer wording?
            </p>
            <button
              onClick={() => {
                addToast({
                  type: 'info',
                  title: 'AI Distractors Calibrated',
                  message: 'Distractors refined with enterprise terminology.',
                });
              }}
              className="w-full py-2 rounded-xl text-[11px] font-extrabold text-[#3D172D] bg-white border border-[#FF319F]/40 hover:bg-[#FF319F]/10 transition-colors"
            >
              Enhance Distractors with AI
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Learner Preview Modal */}
      {previewOpen && currentQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[#FFF8F4] rounded-3xl max-w-xl w-full border border-[#E8DDE4] shadow-2xl overflow-hidden p-6 space-y-6 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#E8DDE4] pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FF319F] text-[#3D172D]">
                  Learner Preview Mode
                </span>
                <span className="text-xs text-[#756873]">Question {selectedIndex + 1} of {questions.length}</span>
              </div>
              <button
                onClick={() => setPreviewOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F5EFF2]"
              >
                <X className="w-5 h-5 text-[#3D172D]" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-[#E8DDE4] shadow-xs">
              <h3 className="text-base font-bold text-[#21151E] mb-4">
                {currentQuestion.prompt}
              </h3>

              <div className="space-y-2">
                {currentQuestion.options.map((opt) => (
                  <div
                    key={opt.id}
                    className="p-3 rounded-xl border border-[#E8DDE4] hover:border-[#FF319F] hover:bg-[#FFF8F4] text-xs font-semibold text-[#21151E] cursor-pointer transition-colors"
                  >
                    {opt.text}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#756873]">
              <span>Time Limit: {currentQuestion.timeLimitSeconds ? `${currentQuestion.timeLimitSeconds}s` : 'Unlimited'}</span>
              <button
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 rounded-full font-bold text-[#3D172D] bg-[#FF319F]"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Assignment Modal */}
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
