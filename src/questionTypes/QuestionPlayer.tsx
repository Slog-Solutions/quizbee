import React from 'react';
import { Volume2 } from 'lucide-react';
import { QUESTION_TYPE_REGISTRY } from './registry';
import type { QuestionPlayerProps } from './_shared/types';
import { useAccommodations } from '../accommodations/AccommodationProvider';
import { KatexFormula } from '../components/math/KatexFormula';

export const QuestionPlayer: React.FC<QuestionPlayerProps & { showPrompt?: boolean }> = ({
  question,
  value,
  onChange,
  disabled,
  accommodations: explicitAccommodations,
  showPrompt = false,
}) => {
  const ctx = useAccommodations();
  const activeAccom = explicitAccommodations ?? ctx.accommodations;
  const plugin = QUESTION_TYPE_REGISTRY[question.type];
  const mediaUrl = question.media?.url || question.mediaUrl;
  const hasMathSyntax = /\\frac|\\sqrt|\\pi|\^/.test(question.prompt || '');

  return (
    <div className="space-y-3">
      {showPrompt && question.prompt && (
        <div className="flex items-start justify-between gap-3">
          <div className="text-base font-extrabold leading-snug">
            {hasMathSyntax ? <KatexFormula expression={question.prompt} /> : question.prompt}
          </div>
          {activeAccom?.readAloud && (
            <button
              type="button"
              onClick={() => ctx.speakText(question.prompt)}
              aria-label="Read question aloud"
              className="p-2 rounded-xl bg-white/15 border border-current/20 shrink-0 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {mediaUrl && (
        <div className="rounded-2xl overflow-hidden border border-current/15 bg-black/20 p-2 flex justify-center">
          {/\.(mp4|webm)$/i.test(mediaUrl) ? (
            <video src={mediaUrl} controls className="max-h-56 rounded-xl" />
          ) : /\.(mp3|wav|ogg)$/i.test(mediaUrl) ? (
            <audio src={mediaUrl} controls className="w-full" />
          ) : (
            <img src={mediaUrl} alt={question.media?.alt || 'Question media'} className="max-h-56 rounded-xl object-contain" />
          )}
        </div>
      )}

      {plugin ? (
        <plugin.Player
          question={question}
          value={value}
          onChange={onChange}
          disabled={disabled}
          accommodations={activeAccom}
        />
      ) : (
        <div className="p-4 rounded-xl bg-amber-50 text-amber-900 text-xs font-bold">
          Unsupported question type: {question.type}
        </div>
      )}
    </div>
  );
};
