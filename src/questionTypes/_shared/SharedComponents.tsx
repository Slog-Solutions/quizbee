import React, { useMemo, useRef, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Mic,
  Plus,
  RotateCcw,
  Trash2,
  Video,
} from 'lucide-react';
import type { QuestionEditorProps, QuestionPlayerProps, QuestionReviewProps } from './types';
import { KatexFormula } from '../../components/math/KatexFormula';
import { UploadControl } from '../../components/common/UploadControl';
import type { SubmissionResponse } from '../../types';

// ---------------------------------------------------------------------------
// Generic Review Wrapper
// ---------------------------------------------------------------------------
export const GenericReview: React.FC<QuestionReviewProps> = ({
  question,
  value,
  answerRecord,
}) => {
  const isCorrect = answerRecord?.isCorrect;
  const needsManual = answerRecord?.needsManualGrading;
  return (
    <div className="p-4 rounded-2xl border border-[#E8DDE4] bg-white space-y-2 text-xs text-[#21151E]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-black text-[#3D172D] uppercase tracking-wider text-[10px]">
          {question.type.replace(/_/g, ' ')} Review
        </span>
        {needsManual ? (
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
            Pending Instructor Review
          </span>
        ) : isCorrect !== undefined ? (
          <span
            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
              isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}
          >
            {isCorrect ? 'Correct' : 'Incorrect'}
          </span>
        ) : null}
      </div>
      {value && (
        <pre className="text-[11px] bg-[#FFF8F4] p-2.5 rounded-xl border border-[#E8DDE4] overflow-x-auto font-mono">
          {JSON.stringify(value, null, 2)}
        </pre>
      )}
      {question.explanation && (
        <p className="text-xs text-[#756873]">
          <strong className="text-[#3D172D]">Explanation:</strong> {question.explanation}
        </p>
      )}
      {question.rubric && (
        <p className="text-xs text-[#756873]">
          <strong className="text-[#3D172D]">Rubric:</strong> {question.rubric}
        </p>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 1. Choice (multiple_choice, multiple_select, true_false, poll)
// ---------------------------------------------------------------------------
export const ChoiceEditor: React.FC<
  QuestionEditorProps & { allowMultiple?: boolean; isPoll?: boolean; fixedBinary?: boolean }
> = ({ question, onChange, allowMultiple = false, isPoll = false, fixedBinary = false }) => {
  const options = question.options || [];
  const correctIds = new Set<string>(
    question.answerKey?.correctOptionIds ||
      options.filter((o) => o.isCorrect).map((o) => o.id)
  );

  const syncChoiceUpdate = (nextOptions: typeof options, nextCorrectIds: Set<string>) => {
    const arr = [...nextCorrectIds];
    onChange({
      options: nextOptions.map((o) => ({ ...o, isCorrect: nextCorrectIds.has(o.id) })),
      answerKey: isPoll ? undefined : { ...(question.answerKey || {}), correctOptionIds: arr },
    });
  };

  const toggleCorrect = (id: string) => {
    if (isPoll) return;
    if (!allowMultiple) {
      syncChoiceUpdate(options, new Set([id]));
      return;
    }
    const next = new Set(correctIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    syncChoiceUpdate(options, next);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">
          {isPoll ? 'Poll Options (Ungraded)' : allowMultiple ? 'Choices (Check all correct)' : 'Answer Choices (Select 1 correct)'}
        </span>
        {!fixedBinary && (
          <button
            type="button"
            onClick={() => {
              const id = `opt_${Math.random().toString(36).slice(2, 7)}`;
              syncChoiceUpdate([...options, { id, text: `Option ${options.length + 1}` }], correctIds);
            }}
            className="text-xs font-bold text-[#FF319F] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Option
          </button>
        )}
      </div>

      {options.map((opt, idx) => {
        const active = correctIds.has(opt.id);
        return (
          <div key={opt.id} className="flex items-center gap-2">
            {!isPoll && (
              <button
                type="button"
                onClick={() => toggleCorrect(opt.id)}
                title="Toggle correct option"
                className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-500 border-emerald-600 text-white'
                    : 'bg-[#FFF8F4] border-[#E8DDE4] text-[#756873]'
                }`}
              >
                <Check className="w-4 h-4" />
              </button>
            )}
            <input
              type="text"
              value={opt.text}
              disabled={fixedBinary}
              onChange={(e) => {
                const next = options.map((o) => (o.id === opt.id ? { ...o, text: e.target.value } : o));
                syncChoiceUpdate(next, correctIds);
              }}
              placeholder={`Option ${idx + 1}`}
              className="flex-1 px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
            />
            {!fixedBinary && options.length > 2 && (
              <button
                type="button"
                onClick={() => {
                  const next = options.filter((o) => o.id !== opt.id);
                  const nextSet = new Set(correctIds);
                  nextSet.delete(opt.id);
                  syncChoiceUpdate(next, nextSet);
                }}
                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const ChoicePlayer: React.FC<QuestionPlayerProps & { allowMultiple?: boolean }> = ({
  question,
  value,
  onChange,
  disabled,
  allowMultiple = false,
}) => {
  const selected = value?.selectedOptionIds || [];
  const colors = [
    'border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25',
    'border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25',
    'border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25',
    'border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25',
  ];

  const handleSelect = (optId: string) => {
    if (disabled) return;
    if (allowMultiple) {
      const exists = selected.includes(optId);
      const next = exists ? selected.filter((id) => id !== optId) : [...selected, optId];
      onChange({ ...value, selectedOptionIds: next });
    } else {
      onChange({ ...value, selectedOptionIds: [optId] });
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {(question.options || []).map((opt, idx) => {
        const isChosen = selected.includes(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            onClick={() => handleSelect(opt.id)}
            className={`p-4 rounded-2xl border text-left font-bold text-sm transition-all flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 ${
              colors[idx % colors.length]
            } ${isChosen ? 'ring-3 ring-[#FF319F] border-[#FF319F]' : ''}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-black/15 text-xs font-black flex items-center justify-center shrink-0">
                {String.fromCharCode(65 + idx)}
              </span>
              <span className="break-words">{opt.text}</span>
            </div>
            {isChosen && <Check className="w-4 h-4 text-[#FF319F] shrink-0" />}
          </button>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. Text Inputs (short_text, word_cloud, open_ended)
// ---------------------------------------------------------------------------
export const TextAnswerEditor: React.FC<
  QuestionEditorProps & { mode: 'short_text' | 'word_cloud' | 'open_ended' }
> = ({ question, onChange, mode }) => {
  const accepted: string[] =
    question.answerKey?.acceptedAnswers ||
    (question.options || []).filter((o) => o.isCorrect !== false && o.text).map((o) => o.text);

  if (mode === 'word_cloud') {
    return (
      <div className="space-y-2 text-xs text-[#756873]">
        <label className="block font-bold text-[#3D172D]">Max Words Per Participant</label>
        <input
          type="number"
          min={1}
          max={10}
          value={Number(question.config?.maxWords ?? 3)}
          onChange={(e) =>
            onChange({ config: { ...(question.config || {}), maxWords: Number(e.target.value) || 3 } })
          }
          className="w-28 px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-[#21151E] font-semibold"
        />
      </div>
    );
  }

  if (mode === 'open_ended') {
    return (
      <div className="space-y-2">
        <label className="block text-xs font-bold text-[#3D172D]">Grading Rubric / Sample Answer</label>
        <textarea
          rows={3}
          value={question.rubric || ''}
          onChange={(e) => onChange({ rubric: e.target.value })}
          placeholder="Outline key concepts expected in strong responses..."
          className="w-full p-3 rounded-xl border border-[#E8DDE4] bg-white text-xs text-[#21151E]"
        />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Accepted Short Answers (One per row)</span>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-[#756873] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(question.config?.caseSensitive)}
            onChange={(e) =>
              onChange({
                config: { ...(question.config || {}), caseSensitive: e.target.checked },
                answerKey: { ...(question.answerKey || {}), acceptedAnswers: accepted, caseSensitive: e.target.checked },
              })
            }
          />
          Case Sensitive
        </label>
      </div>
      <textarea
        rows={3}
        value={accepted.join('\n')}
        onChange={(e) => {
          const list = e.target.value
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          onChange({
            options: [],
            answerKey: { acceptedAnswers: list, caseSensitive: Boolean(question.config?.caseSensitive) },
          });
        }}
        placeholder="Type accepted answers, one per line..."
        className="w-full p-3 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
      />
    </div>
  );
};

export const TextAnswerPlayer: React.FC<QuestionPlayerProps & { multiline?: boolean; placeholder?: string }> = ({
  value,
  onChange,
  disabled,
  multiline = false,
  placeholder = 'Type your answer...',
}) => {
  const val = value?.textAnswer ?? '';
  if (multiline) {
    return (
      <textarea
        rows={4}
        disabled={disabled}
        value={val}
        onChange={(e) => onChange({ ...value, textAnswer: e.target.value })}
        placeholder={placeholder}
        className="w-full p-4 rounded-2xl border border-current/25 bg-white/95 text-[#21151E] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF319F]"
      />
    );
  }
  return (
    <input
      type="text"
      disabled={disabled}
      value={val}
      onChange={(e) => onChange({ ...value, textAnswer: e.target.value })}
      placeholder={placeholder}
      className="w-full px-4 py-3.5 rounded-2xl border border-current/25 bg-white/95 text-[#21151E] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF319F]"
    />
  );
};

// ---------------------------------------------------------------------------
// 3. Reorder (@dnd-kit/sortable + accessible move buttons)
// ---------------------------------------------------------------------------
const SortableOrderItem: React.FC<{
  id: string;
  text: string;
  idx: number;
  total: number;
  disabled?: boolean;
  onMove: (dir: -1 | 1) => void;
}> = ({ id, text, idx, total, disabled, onMove }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-current/20 bg-white/95 text-[#21151E] text-xs font-bold"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${text}`}
          className="cursor-grab text-[#756873]"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <span className="w-6 h-6 rounded-md bg-[#3D172D] text-white text-[11px] font-black flex items-center justify-center">
          {idx + 1}
        </span>
        <span>{text}</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled || idx === 0}
          aria-label={`Move ${text} up`}
          onClick={() => onMove(-1)}
          className="p-1.5 rounded-lg border border-[#E8DDE4] hover:bg-[#FFF8F4] disabled:opacity-40 cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={disabled || idx === total - 1}
          aria-label={`Move ${text} down`}
          onClick={() => onMove(1)}
          className="p-1.5 rounded-lg border border-[#E8DDE4] hover:bg-[#FFF8F4] disabled:opacity-40 cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const ReorderEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const items = question.options || [];
  const updateItems = (next: typeof items) => {
    onChange({
      options: next,
      answerKey: { orderedIds: next.map((o) => o.id) },
    });
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Correct Sequence (Top to Bottom)</span>
        <button
          type="button"
          onClick={() =>
            updateItems([
              ...items,
              { id: `step_${Math.random().toString(36).slice(2, 7)}`, text: `Step ${items.length + 1}` },
            ])
          }
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Step
        </button>
      </div>
      {items.map((opt, idx) => (
        <div key={opt.id} className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-[#F5EFF2] text-[#3D172D] text-[11px] font-black flex items-center justify-center">
            {idx + 1}
          </span>
          <input
            type="text"
            value={opt.text}
            onChange={(e) => updateItems(items.map((o) => (o.id === opt.id ? { ...o, text: e.target.value } : o)))}
            className="flex-1 px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
          />
          {items.length > 2 && (
            <button
              type="button"
              onClick={() => updateItems(items.filter((o) => o.id !== opt.id))}
              className="p-1.5 text-rose-500 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export const ReorderPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const options = question.options || [];
  const currentIds =
    value?.orderedIds && value.orderedIds.length === options.length
      ? value.orderedIds
      : options.map((o) => o.id);
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const commitOrder = (nextIds: string[]) => {
    onChange({ ...value, orderedIds: nextIds });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (disabled || !event.over || event.active.id === event.over.id) return;
    const oldIdx = currentIds.indexOf(String(event.active.id));
    const newIdx = currentIds.indexOf(String(event.over.id));
    if (oldIdx >= 0 && newIdx >= 0) {
      commitOrder(arrayMove(currentIds, oldIdx, newIdx));
    }
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={currentIds} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {currentIds.map((id, idx) => {
            const item = byId.get(id);
            if (!item) return null;
            return (
              <SortableOrderItem
                key={id}
                id={id}
                text={item.text}
                idx={idx}
                total={currentIds.length}
                disabled={disabled}
                onMove={(dir) => commitOrder(arrayMove(currentIds, idx, idx + dir))}
              />
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
};

// ---------------------------------------------------------------------------
// 4. Matching & Categorize
// ---------------------------------------------------------------------------
export const MatchingEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const options = question.options || [];
  const pairs: Record<string, string> = { ...(question.answerKey?.pairs || {}) };
  for (const o of options) {
    if (!pairs[o.id] && o.matchTarget) pairs[o.id] = o.matchTarget;
  }

  const update = (nextOpts: typeof options, nextPairs: Record<string, string>) => {
    onChange({
      options: nextOpts.map((o) => ({ ...o, matchTarget: nextPairs[o.id] || '' })),
      config: { ...(question.config || {}), targets: [...new Set(Object.values(nextPairs).filter(Boolean))] },
      answerKey: { pairs: nextPairs },
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Matching Pairs</span>
        <button
          type="button"
          onClick={() => {
            const id = `m_${Math.random().toString(36).slice(2, 7)}`;
            update([...options, { id, text: 'New Term' }], { ...pairs, [id]: 'Matching Definition' });
          }}
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Pair
        </button>
      </div>
      {options.map((opt) => (
        <div key={opt.id} className="grid grid-cols-2 gap-2 items-center">
          <input
            type="text"
            value={opt.text}
            onChange={(e) =>
              update(
                options.map((o) => (o.id === opt.id ? { ...o, text: e.target.value } : o)),
                pairs
              )
            }
            placeholder="Left term"
            className="px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
          />
          <input
            type="text"
            value={pairs[opt.id] || ''}
            onChange={(e) => update(options, { ...pairs, [opt.id]: e.target.value })}
            placeholder="Right match"
            className="px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
          />
        </div>
      ))}
    </div>
  );
};

export const MatchingPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const options = question.options || [];
  const targets =
    question.matchTargets ||
    question.config?.targets ||
    [...new Set(options.map((o) => o.matchTarget).filter(Boolean) as string[])];
  const pairs = value?.matchingPairs || {};

  return (
    <div className="space-y-2.5">
      {options.map((opt) => (
        <div
          key={opt.id}
          className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center p-3 rounded-xl bg-white/95 text-[#21151E] border border-[#E8DDE4]"
        >
          <span className="text-xs font-bold">{opt.text}</span>
          <select
            disabled={disabled}
            aria-label={`Match for ${opt.text}`}
            value={pairs[opt.id] || ''}
            onChange={(e) =>
              onChange({
                ...value,
                matchingPairs: { ...pairs, [opt.id]: e.target.value },
              })
            }
            className="px-3 py-2 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-semibold"
          >
            <option value="">Select match...</option>
            {targets.map((t: string) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
};

export const CategorizeEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const options = question.options || [];
  const assignments: Record<string, string> = { ...(question.answerKey?.assignments || {}) };
  for (const o of options) {
    if (!assignments[o.id] && o.category) assignments[o.id] = o.category;
  }

  const update = (nextOpts: typeof options, nextAssign: Record<string, string>) => {
    const categories = [...new Set(Object.values(nextAssign).filter(Boolean))].sort();
    onChange({
      options: nextOpts.map((o) => ({ ...o, category: nextAssign[o.id] || '' })),
      config: { ...(question.config || {}), categories },
      answerKey: { assignments: nextAssign },
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Cards &amp; Correct Category Buckets</span>
        <button
          type="button"
          onClick={() => {
            const id = `c_${Math.random().toString(36).slice(2, 7)}`;
            update([...options, { id, text: 'New Item' }], { ...assignments, [id]: 'Category A' });
          }}
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Item
        </button>
      </div>
      {options.map((opt) => (
        <div key={opt.id} className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={opt.text}
            onChange={(e) =>
              update(
                options.map((o) => (o.id === opt.id ? { ...o, text: e.target.value } : o)),
                assignments
              )
            }
            placeholder="Card item"
            className="px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
          />
          <input
            type="text"
            value={assignments[opt.id] || ''}
            onChange={(e) => update(options, { ...assignments, [opt.id]: e.target.value })}
            placeholder="Bucket name"
            className="px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
          />
        </div>
      ))}
    </div>
  );
};

export const CategorizePlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const options = question.options || [];
  const categories: string[] =
    question.categories ||
    question.config?.categories ||
    [...new Set(options.map((o) => o.category).filter(Boolean) as string[])];
  const assignments = value?.categoryAssignments || {};

  return (
    <div className="space-y-2.5">
      {options.map((opt) => (
        <div
          key={opt.id}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white/95 text-[#21151E] border border-[#E8DDE4]"
        >
          <span className="text-xs font-bold">{opt.text}</span>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = assignments[opt.id] === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChange({
                      ...value,
                      categoryAssignments: { ...assignments, [opt.id]: cat },
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                    active
                      ? 'bg-[#FF319F] text-[#3D172D] border-[#FF319F]'
                      : 'bg-[#FFF8F4] text-[#3D172D] border-[#E8DDE4]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Fill in the Blank & Dropdown Cloze
// ---------------------------------------------------------------------------
export const FillBlankEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const template = String(question.config?.template || '');
  const acceptedPerBlank: string[][] = question.answerKey?.acceptedPerBlank || [['']];
  const blankCount = Math.max(1, (template.match(/\[\[blank\]\]/gi) || []).length);

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-bold text-[#3D172D]">
        Sentence Template (use <code className="bg-[#F5EFF2] px-1 rounded">[[blank]]</code> placeholders)
      </label>
      <textarea
        rows={2}
        value={template}
        onChange={(e) => {
          const val = e.target.value;
          const cnt = Math.max(1, (val.match(/\[\[blank\]\]/gi) || []).length);
          const padded = Array.from({ length: cnt }, (_, idx) => acceptedPerBlank[idx] || ['']);
          onChange({
            config: { ...(question.config || {}), template: val, blanksCount: cnt },
            answerKey: { acceptedPerBlank: padded },
          });
        }}
        className="w-full p-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
      />
      {Array.from({ length: blankCount }, (_, i) => (
        <div key={i} className="space-y-1">
          <label className="block text-[11px] font-bold text-[#756873]">
            Blank #{i + 1} Accepted Answers (comma-separated)
          </label>
          <input
            type="text"
            value={(acceptedPerBlank[i] || []).join(', ')}
            onChange={(e) => {
              const next = Array.from({ length: blankCount }, (_, idx) =>
                idx === i
                  ? e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : acceptedPerBlank[idx] || []
              );
              onChange({ answerKey: { acceptedPerBlank: next } });
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
          />
        </div>
      ))}
    </div>
  );
};

export const FillBlankPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const template = String(question.config?.template || question.prompt || '[[blank]]');
  const parts = template.split(/\[\[blank\]\]/gi);
  const blanksCount = Math.max(1, parts.length - 1);
  const blanks = value?.blanks || Array.from({ length: blanksCount }, () => '');

  return (
    <div className="p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] leading-loose text-sm font-semibold">
      {parts.map((text, idx) => (
        <React.Fragment key={idx}>
          <span>{text}</span>
          {idx < blanksCount && (
            <input
              type="text"
              disabled={disabled}
              aria-label={`Blank ${idx + 1}`}
              value={blanks[idx] || ''}
              onChange={(e) => {
                const next = Array.from({ length: blanksCount }, (_, bIdx) =>
                  bIdx === idx ? e.target.value : blanks[bIdx] || ''
                );
                onChange({ ...value, blanks: next });
              }}
              placeholder={`Blank ${idx + 1}`}
              className="mx-1.5 inline-block w-36 px-2.5 py-1 rounded-lg border-2 border-[#FF319F]/60 bg-[#FFF8F4] text-xs font-bold text-[#3D172D]"
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

export const DropdownEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const slots: Array<{ id: string; label?: string; options: Array<{ id: string; text: string }> }> =
    question.config?.slots || [];
  const correctBySlot: Record<string, string> = question.answerKey?.correctBySlot || {};

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Dropdown Slots</span>
        <button
          type="button"
          onClick={() => {
            const sid = `slot_${slots.length + 1}`;
            const nextSlots = [
              ...slots,
              {
                id: sid,
                label: `Slot ${slots.length + 1}`,
                options: [
                  { id: `${sid}_a`, text: 'Correct choice' },
                  { id: `${sid}_b`, text: 'Distractor' },
                ],
              },
            ];
            onChange({
              config: { ...(question.config || {}), slots: nextSlots },
              answerKey: { correctBySlot: { ...correctBySlot, [sid]: `${sid}_a` } },
            });
          }}
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Dropdown Slot
        </button>
      </div>
      <input
        type="text"
        value={question.config?.template || ''}
        onChange={(e) => onChange({ config: { ...(question.config || {}), template: e.target.value } })}
        placeholder="Sentence with [[slot_1]] tokens..."
        className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold text-[#21151E]"
      />
      {slots.map((slot) => (
        <div key={slot.id} className="p-3 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#3D172D]">
            <span>{slot.label || slot.id} (<code>[[{slot.id}]]</code>)</span>
            <select
              value={correctBySlot[slot.id] || ''}
              onChange={(e) =>
                onChange({ answerKey: { correctBySlot: { ...correctBySlot, [slot.id]: e.target.value } } })
              }
              className="px-2 py-1 rounded-lg border border-[#E8DDE4] bg-white text-[11px]"
            >
              {slot.options.map((o) => (
                <option key={o.id} value={o.id}>
                  Correct: {o.text}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={slot.options.map((o) => o.text).join(', ')}
            onChange={(e) => {
              const texts = e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              const nextOpts = texts.map((text, idx) => ({
                id: slot.options[idx]?.id || `${slot.id}_${idx}`,
                text,
              }));
              const nextSlots = slots.map((s) => (s.id === slot.id ? { ...s, options: nextOpts } : s));
              onChange({
                config: { ...(question.config || {}), slots: nextSlots },
                answerKey: {
                  correctBySlot: {
                    ...correctBySlot,
                    [slot.id]: nextOpts[0]?.id || '',
                  },
                },
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#E8DDE4] bg-white text-xs"
            placeholder="Comma-separated options"
          />
        </div>
      ))}
    </div>
  );
};

export const DropdownPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const slots: Array<{ id: string; label?: string; options: Array<{ id: string; text: string }> }> =
    question.config?.slots || [];
  const chosen = value?.dropdowns || {};

  return (
    <div className="p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] space-y-3">
      {question.config?.template && (
        <p className="text-xs text-[#756873] font-medium">{question.config.template}</p>
      )}
      <div className="space-y-2">
        {slots.map((slot) => (
          <div key={slot.id} className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#3D172D]">{slot.label || slot.id}</span>
            <select
              disabled={disabled}
              aria-label={`Dropdown ${slot.label || slot.id}`}
              value={chosen[slot.id] || ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  dropdowns: { ...chosen, [slot.id]: e.target.value },
                })
              }
              className="flex-1 max-w-xs px-3 py-2 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-bold"
            >
              <option value="">Choose option...</option>
              {(slot.options || []).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.text}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. Math Response (KaTeX preview + keypad)
// ---------------------------------------------------------------------------
export const MathResponseEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const accepted: string[] = question.answerKey?.acceptedExpressions || [];
  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-bold text-[#3D172D]">
        Accepted Math Expressions (LaTeX or numeric, one per line)
      </label>
      <textarea
        rows={2}
        value={accepted.join('\n')}
        onChange={(e) =>
          onChange({
            answerKey: {
              acceptedExpressions: e.target.value
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
              tolerance: Number(question.answerKey?.tolerance ?? 0.001),
            },
          })
        }
        placeholder="e.g. \frac{1}{2} or 2x+4"
        className="w-full p-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-mono text-[#21151E]"
      />
      {accepted[0] && (
        <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] text-xs">
          Preview: <KatexFormula expression={accepted[0]} />
        </div>
      )}
    </div>
  );
};

export const MathResponsePlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const expr = value?.mathExpression || '';
  const snippets = ['\\frac{}{}', '\\sqrt{}', '^2', '\\pi', 'x'];

  return (
    <div className="p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {snippets.map((sym) => (
          <button
            key={sym}
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...value, mathExpression: `${expr}${sym}` })}
            className="px-2.5 py-1 rounded-lg bg-[#F5EFF2] hover:bg-[#EFE4EA] text-xs font-mono font-bold text-[#3D172D] cursor-pointer"
          >
            {sym}
          </button>
        ))}
      </div>
      <input
        type="text"
        disabled={disabled}
        aria-label="Math expression input"
        value={expr}
        onChange={(e) => onChange({ ...value, mathExpression: e.target.value })}
        placeholder={question.config?.placeholder || 'Enter expression (e.g. 0.5 or 2x+4)'}
        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-sm font-mono text-[#21151E]"
      />
      {expr && (
        <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] text-sm">
          Rendered: <KatexFormula expression={expr} />
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 7. Hotspot & Diagram Labeling
// ---------------------------------------------------------------------------
export const HotspotEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const target = question.answerKey?.targets?.[0] || { shape: 'circle', x: 0.5, y: 0.5, radius: 0.15 };
  return (
    <div className="space-y-3">
      <UploadControl
        label="Hotspot Canvas Image"
        value={question.config?.imageUrl || ''}
        accept="image/*"
        onChange={(url) => onChange({ config: { ...(question.config || {}), imageUrl: url } })}
      />
      <div className="grid grid-cols-3 gap-2">
        {(['x', 'y', 'radius'] as const).map((field) => (
          <div key={field}>
            <label className="block text-[11px] font-bold text-[#756873] uppercase">{field} (0..1)</label>
            <input
              type="number"
              step="0.05"
              min={0}
              max={1}
              value={Number(target[field] ?? 0.5)}
              onChange={(e) =>
                onChange({
                  answerKey: {
                    targets: [{ ...target, shape: 'circle', [field]: Number(e.target.value) }],
                  },
                })
              }
              className="w-full px-2.5 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export const HotspotPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const pt = value?.point;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const x = rect.width > 0 ? Math.max(0, Math.min(1, Number(((e.clientX - rect.left) / rect.width).toFixed(3)))) : 0.5;
    const y = rect.height > 0 ? Math.max(0, Math.min(1, Number(((e.clientY - rect.top) / rect.height).toFixed(3)))) : 0.5;
    onChange({ ...value, point: { x, y } });
  };

  return (
    <div className="space-y-2">
      <div
        ref={boxRef}
        role="button"
        tabIndex={0}
        aria-label="Hotspot canvas"
        onClick={handleClick}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            onChange({ ...value, point: pt || { x: 0.5, y: 0.5 } });
          }
        }}
        className="relative h-56 rounded-2xl border-2 border-dashed border-[#FF319F]/60 bg-slate-900 overflow-hidden cursor-crosshair flex items-center justify-center"
      >
        {question.config?.imageUrl ? (
          <img
            src={question.config.imageUrl}
            alt="Hotspot target"
            className="w-full h-full object-contain pointer-events-none"
          />
        ) : (
          <span className="text-xs text-white/60 font-semibold pointer-events-none">
            Click anywhere on the diagram canvas ({question.config?.hint || 'Target marker'})
          </span>
        )}
        {pt && (
          <div
            style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
            className="w-6 h-6 -ml-3 -mt-3 rounded-full bg-[#FF319F] border-2 border-white shadow-lg absolute pointer-events-none"
          />
        )}
      </div>
      {pt && (
        <p className="text-[11px] font-mono text-center opacity-80">
          Selected point: ({pt.x}, {pt.y})
        </p>
      )}
    </div>
  );
};

export const LabelingEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const pins: Array<{ id: string; x: number; y: number; hint?: string }> = question.config?.pins || [];
  const pinLabels: Record<string, string> = question.answerKey?.pinLabels || {};

  return (
    <div className="space-y-2.5">
      <UploadControl
        label="Diagram Image URL"
        value={question.config?.imageUrl || ''}
        accept="image/*"
        onChange={(url) => onChange({ config: { ...(question.config || {}), imageUrl: url } })}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Pins &amp; Expected Labels</span>
        <button
          type="button"
          onClick={() => {
            const id = `pin_${pins.length + 1}`;
            const nextPins = [...pins, { id, x: 0.5, y: 0.5, hint: `Pin ${pins.length + 1}` }];
            const nextMap = { ...pinLabels, [id]: `Label ${pins.length + 1}` };
            onChange({
              config: {
                ...(question.config || {}),
                pins: nextPins,
                labelChoices: [...new Set(Object.values(nextMap))],
              },
              answerKey: { pinLabels: nextMap },
            });
          }}
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Pin
        </button>
      </div>
      {pins.map((pin) => (
        <div key={pin.id} className="grid grid-cols-3 gap-2 items-center">
          <span className="text-xs font-bold text-[#3D172D]">{pin.id}</span>
          <input
            type="text"
            value={pinLabels[pin.id] || ''}
            onChange={(e) => {
              const nextMap = { ...pinLabels, [pin.id]: e.target.value };
              onChange({
                config: {
                  ...(question.config || {}),
                  labelChoices: [...new Set(Object.values(nextMap).filter(Boolean))],
                },
                answerKey: { pinLabels: nextMap },
              });
            }}
            placeholder="Correct label"
            className="col-span-2 px-2.5 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold"
          />
        </div>
      ))}
    </div>
  );
};

export const LabelingPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const pins: Array<{ id: string; x: number; y: number; hint?: string }> = question.config?.pins || [];
  const choices: string[] = question.config?.labelChoices || [];
  const labels = value?.labels || {};

  return (
    <div className="space-y-3 p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4]">
      {question.config?.imageUrl && (
        <div className="relative h-48 rounded-xl bg-slate-900 overflow-hidden">
          <img src={question.config.imageUrl} alt="Diagram" className="w-full h-full object-contain" />
          {pins.map((pin, idx) => (
            <span
              key={pin.id}
              style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
              className="absolute -ml-3 -mt-3 w-6 h-6 rounded-full bg-[#FF319F] text-[#3D172D] text-[11px] font-black flex items-center justify-center border border-white"
            >
              {idx + 1}
            </span>
          ))}
        </div>
      )}
      {pins.map((pin, idx) => (
        <div key={pin.id} className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#3D172D]">
            Pin #{idx + 1} {pin.hint ? `(${pin.hint})` : ''}
          </span>
          <select
            disabled={disabled}
            aria-label={`Label for ${pin.id}`}
            value={labels[pin.id] || ''}
            onChange={(e) => onChange({ ...value, labels: { ...labels, [pin.id]: e.target.value } })}
            className="flex-1 max-w-xs px-3 py-1.5 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-semibold"
          >
            <option value="">Choose label...</option>
            {choices.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 8. Drag & Drop Tokens into Zones (@dnd-kit/core + click/select fallback)
// ---------------------------------------------------------------------------
const DraggableTokenChip: React.FC<{ id: string; text: string }> = ({ id, text }) => {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id });
  const style: React.CSSProperties = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : {};
  return (
    <span
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3D172D] text-white text-xs font-bold cursor-grab"
    >
      <GripVertical className="w-3 h-3 opacity-75" />
      {text}
    </span>
  );
};

const DroppableZoneBox: React.FC<{ id: string; label: string; children: React.ReactNode }> = ({
  id,
  label,
  children,
}) => {
  const { isOver, setNodeRef } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`p-3 rounded-xl border-2 border-dashed space-y-2 ${
        isOver ? 'border-[#FF319F] bg-[#FF319F]/10' : 'border-[#E8DDE4] bg-[#FFF8F4]'
      }`}
    >
      <p className="text-xs font-black text-[#3D172D]">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
};

export const DragDropEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const tokens: Array<{ id: string; text: string }> = question.config?.tokens || [];
  const zones: Array<{ id: string; label: string }> = question.config?.zones || [];
  const placements: Record<string, string> = question.answerKey?.placements || {};

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Zones</span>
        <button
          type="button"
          onClick={() => {
            const zId = `zone_${zones.length + 1}`;
            onChange({
              config: {
                ...(question.config || {}),
                zones: [...zones, { id: zId, label: `Zone ${zones.length + 1}` }],
              },
            });
          }}
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Zone
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {zones.map((z) => (
          <input
            key={z.id}
            type="text"
            value={z.label}
            onChange={(e) =>
              onChange({
                config: {
                  ...(question.config || {}),
                  zones: zones.map((item) => (item.id === z.id ? { ...item, label: e.target.value } : item)),
                },
              })
            }
            className="px-2.5 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold"
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Draggable Tokens</span>
        <button
          type="button"
          onClick={() => {
            const tId = `tok_${tokens.length + 1}`;
            onChange({
              config: {
                ...(question.config || {}),
                tokens: [...tokens, { id: tId, text: `Token ${tokens.length + 1}` }],
              },
              answerKey: { placements: { ...placements, [tId]: zones[0]?.id || '' } },
            });
          }}
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Token
        </button>
      </div>
      {tokens.map((tok) => (
        <div key={tok.id} className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={tok.text}
            onChange={(e) =>
              onChange({
                config: {
                  ...(question.config || {}),
                  tokens: tokens.map((t) => (t.id === tok.id ? { ...t, text: e.target.value } : t)),
                },
              })
            }
            className="px-2.5 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold"
          />
          <select
            value={placements[tok.id] || ''}
            onChange={(e) =>
              onChange({ answerKey: { placements: { ...placements, [tok.id]: e.target.value } } })
            }
            className="px-2.5 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                Target: {z.label}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
};

export const DragDropPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const tokens: Array<{ id: string; text: string }> = question.config?.tokens || [];
  const zones: Array<{ id: string; label: string }> = question.config?.zones || [];
  const placements = value?.placements || {};
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const handleDragEnd = (ev: DragEndEvent) => {
    if (disabled || !ev.over) return;
    const tokId = String(ev.active.id);
    const zoneId = String(ev.over.id);
    if (zones.some((z) => z.id === zoneId)) {
      onChange({ ...value, placements: { ...placements, [tokId]: zoneId } });
    }
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] space-y-3">
        <div className="flex flex-wrap gap-2">
          {tokens.map((t) => (
            <DraggableTokenChip key={t.id} id={t.id} text={t.text} />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {zones.map((z) => (
            <DroppableZoneBox key={z.id} id={z.id} label={z.label}>
              {tokens
                .filter((t) => placements[t.id] === z.id)
                .map((t) => (
                  <span key={t.id} className="px-2 py-0.5 rounded bg-[#FF319F]/20 text-xs font-bold">
                    {t.text}
                  </span>
                ))}
            </DroppableZoneBox>
          ))}
        </div>

        {/* Accessible assignment fallback */}
        <div className="space-y-1.5 pt-2 border-t border-[#E8DDE4]">
          {tokens.map((tok) => (
            <div key={tok.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold">{tok.text}</span>
              <select
                disabled={disabled}
                aria-label={`Assign zone for ${tok.text}`}
                value={placements[tok.id] || ''}
                onChange={(e) =>
                  onChange({ ...value, placements: { ...placements, [tok.id]: e.target.value } })
                }
                className="px-2.5 py-1 rounded-lg border border-[#E8DDE4] bg-[#FFF8F4] font-semibold"
              >
                <option value="">Unplaced</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </DndContext>
  );
};

// ---------------------------------------------------------------------------
// 9. Coordinate Graphing
// ---------------------------------------------------------------------------
export const GraphingEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => {
  const expected: Array<{ x: number; y: number }> = question.answerKey?.expectedPoints || [];
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3D172D]">Target Points (x, y)</span>
        <button
          type="button"
          onClick={() => onChange({ answerKey: { expectedPoints: [...expected, { x: 0, y: 0 }], tolerance: 0.25 } })}
          className="text-xs font-bold text-[#FF319F] flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Point
        </button>
      </div>
      {expected.map((pt, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <input
            type="number"
            value={pt.x}
            onChange={(e) =>
              onChange({
                answerKey: {
                  expectedPoints: expected.map((p, i) => (i === idx ? { ...p, x: Number(e.target.value) } : p)),
                  tolerance: 0.25,
                },
              })
            }
            className="w-20 px-2.5 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-mono"
          />
          <input
            type="number"
            value={pt.y}
            onChange={(e) =>
              onChange({
                answerKey: {
                  expectedPoints: expected.map((p, i) => (i === idx ? { ...p, y: Number(e.target.value) } : p)),
                  tolerance: 0.25,
                },
              })
            }
            className="w-20 px-2.5 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-mono"
          />
        </div>
      ))}
    </div>
  );
};

export const GraphingPlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => {
  const minX = Number(question.config?.minX ?? -5);
  const maxX = Number(question.config?.maxX ?? 5);
  const minY = Number(question.config?.minY ?? -5);
  const maxY = Number(question.config?.maxY ?? 5);
  const points = value?.points || [];

  const togglePoint = (gx: number, gy: number) => {
    if (disabled) return;
    const exists = points.some((p) => p.x === gx && p.y === gy);
    const next = exists ? points.filter((p) => !(p.x === gx && p.y === gy)) : [...points, { x: gx, y: gy }];
    onChange({ ...value, points: next });
  };

  const xs = Array.from({ length: maxX - minX + 1 }, (_, i) => minX + i);
  const ys = Array.from({ length: maxY - minY + 1 }, (_, i) => maxY - i);

  return (
    <div className="p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] space-y-2">
      <div className="flex items-center justify-between text-xs font-bold text-[#3D172D]">
        <span>Click grid intersections to plot points ({points.length} plotted)</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange({ ...value, points: [] })}
          className="text-[11px] text-[#756873] hover:text-[#3D172D] flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Clear
        </button>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${xs.length}, minmax(0, 1fr))` }}>
        {ys.map((gy) =>
          xs.map((gx) => {
            const plotted = points.some((p) => p.x === gx && p.y === gy);
            const isOrigin = gx === 0 && gy === 0;
            return (
              <button
                key={`${gx}_${gy}`}
                type="button"
                disabled={disabled}
                aria-label={`Plot (${gx}, ${gy})`}
                onClick={() => togglePoint(gx, gy)}
                className={`h-6 rounded border text-[9px] font-mono cursor-pointer ${
                  plotted
                    ? 'bg-[#FF319F] text-[#3D172D] border-[#3D172D] font-black'
                    : isOrigin
                    ? 'bg-[#FFC48A]/40 border-[#3D172D]/40'
                    : 'bg-[#FFF8F4] border-[#E8DDE4] hover:border-[#FF319F]'
                }`}
              >
                {plotted ? '●' : isOrigin ? '0' : ''}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 10. Draw, Audio & Video Manual Responses + Instructional Slide
// ---------------------------------------------------------------------------
export const DrawEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => (
  <div className="space-y-2">
    <UploadControl
      label="Optional Background Canvas Image"
      value={question.config?.backgroundUrl || ''}
      accept="image/*"
      onChange={(url) => onChange({ config: { ...(question.config || {}), backgroundUrl: url } })}
    />
    <textarea
      rows={2}
      value={question.rubric || ''}
      onChange={(e) => onChange({ rubric: e.target.value })}
      placeholder="Sketch evaluation rubric..."
      className="w-full p-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs text-[#21151E]"
    />
  </div>
);

export const DrawPlayer: React.FC<QuestionPlayerProps> = ({ value, onChange, disabled }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);

  const exportSketch = () => {
    try {
      const dataUrl = canvasRef.current?.toDataURL('image/png') || 'data:image/png;base64,sketch';
      onChange({ ...value, drawingData: dataUrl });
    } catch {
      onChange({ ...value, drawingData: 'data:image/png;base64,sketch' });
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] space-y-2">
      <div className="flex items-center justify-between text-xs font-bold text-[#3D172D]">
        <span>Drawing Canvas</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            const ctx = canvasRef.current?.getContext?.('2d');
            if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            onChange({ ...value, drawingData: '' });
          }}
          className="text-[11px] text-[#756873] cursor-pointer"
        >
          Clear
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={480}
        height={200}
        aria-label="Sketch canvas"
        onMouseDown={(e) => {
          if (disabled || !canvasRef.current) return;
          setDrawing(true);
          const ctx = canvasRef.current.getContext?.('2d');
          const rect = canvasRef.current.getBoundingClientRect();
          if (ctx) {
            ctx.strokeStyle = '#3D172D';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
          }
        }}
        onMouseMove={(e) => {
          if (!drawing || disabled || !canvasRef.current) return;
          const ctx = canvasRef.current.getContext?.('2d');
          const rect = canvasRef.current.getBoundingClientRect();
          if (ctx) {
            ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
            ctx.stroke();
          }
        }}
        onMouseUp={() => {
          setDrawing(false);
          exportSketch();
        }}
        className="w-full h-44 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] cursor-crosshair"
      />
      <button
        type="button"
        disabled={disabled}
        onClick={exportSketch}
        className="px-3 py-1.5 rounded-lg bg-[#F5EFF2] text-xs font-bold text-[#3D172D] cursor-pointer"
      >
        Save Sketch
      </button>
    </div>
  );
};

export const MediaResponseEditor: React.FC<QuestionEditorProps & { kind: 'audio' | 'video' }> = ({
  question,
  onChange,
  kind,
}) => (
  <div className="space-y-2">
    <label className="block text-xs font-bold text-[#3D172D]">
      Max {kind === 'audio' ? 'Audio' : 'Video'} Duration (Seconds)
    </label>
    <input
      type="number"
      min={10}
      max={300}
      value={Number(question.config?.maxDurationSec ?? 90)}
      onChange={(e) =>
        onChange({ config: { ...(question.config || {}), maxDurationSec: Number(e.target.value) || 90 } })
      }
      className="w-28 px-3 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs font-semibold"
    />
    <textarea
      rows={2}
      value={question.rubric || ''}
      onChange={(e) => onChange({ rubric: e.target.value })}
      placeholder="Instructor grading rubric..."
      className="w-full p-2.5 rounded-xl border border-[#E8DDE4] bg-white text-xs"
    />
  </div>
);

export const MediaResponsePlayer: React.FC<QuestionPlayerProps & { kind: 'audio' | 'video' }> = ({
  value,
  onChange,
  disabled,
  kind,
}) => {
  const url = kind === 'audio' ? value?.audioUrl || '' : value?.videoUrl || '';
  const updateUrl = (nextUrl: string) => {
    onChange(kind === 'audio' ? { ...value, audioUrl: nextUrl } : { ...value, videoUrl: nextUrl });
  };
  return (
    <div className="p-4 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-bold text-[#3D172D]">
        {kind === 'audio' ? <Mic className="w-4 h-4 text-[#FF319F]" /> : <Video className="w-4 h-4 text-[#FF319F]" />}
        <span>{kind === 'audio' ? 'Audio' : 'Video'} Submission</span>
      </div>
      <UploadControl
        label={`Upload or Paste ${kind === 'audio' ? 'Audio' : 'Video'} Link`}
        value={url}
        accept={kind === 'audio' ? 'audio/*' : 'video/*'}
        onChange={updateUrl}
      />
      <input
        type="text"
        disabled={disabled}
        aria-label={`${kind} response URL`}
        value={url}
        onChange={(e) => updateUrl(e.target.value)}
        placeholder={`Or paste ${kind} recording link...`}
        className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] bg-[#FFF8F4] text-xs font-semibold"
      />
    </div>
  );
};

export const SlideEditor: React.FC<QuestionEditorProps> = ({ question, onChange }) => (
  <div className="space-y-2">
    <label className="block text-xs font-bold text-[#3D172D]">Slide Content (Markdown)</label>
    <textarea
      rows={6}
      value={question.slideContent || ''}
      onChange={(e) => onChange({ slideContent: e.target.value })}
      placeholder="### Key Takeaways..."
      className="w-full p-3 rounded-xl border border-[#E8DDE4] bg-white text-xs font-mono text-[#21151E]"
    />
  </div>
);

export const SlidePlayer: React.FC<QuestionPlayerProps> = ({ question, value, onChange, disabled }) => (
  <div className="p-5 rounded-2xl bg-white/95 text-[#21151E] border border-[#E8DDE4] space-y-3">
    <div className="whitespace-pre-line text-sm leading-relaxed font-medium">
      {question.slideContent || question.prompt}
    </div>
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange({ ...value, textAnswer: 'acknowledged' })}
      className="px-4 py-2 rounded-xl bg-[#3D172D] text-white text-xs font-bold cursor-pointer"
    >
      Got it — Continue
    </button>
  </div>
);
