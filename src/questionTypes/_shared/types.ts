import React from 'react';
import type {
  AccommodationProfile,
  Question,
  QuestionTypeMeta,
  SubmissionResponse,
} from '../../types';

export interface QuestionEditorProps {
  question: Question;
  onChange: (updates: Partial<Question>) => void;
}

export interface QuestionPlayerProps {
  question: Question;
  value: SubmissionResponse | undefined;
  onChange: (nextValue: SubmissionResponse) => void;
  disabled?: boolean;
  accommodations?: Partial<AccommodationProfile> | null;
}

export interface QuestionReviewProps {
  question: Question;
  value?: SubmissionResponse;
  answerRecord?: {
    isCorrect?: boolean;
    credit?: number;
    pointsEarned?: number;
    needsManualGrading?: boolean;
  };
}

export interface QuestionTypePlugin {
  meta: QuestionTypeMeta;
  Editor: React.FC<QuestionEditorProps>;
  Player: React.FC<QuestionPlayerProps>;
  Review: React.FC<QuestionReviewProps>;
}
