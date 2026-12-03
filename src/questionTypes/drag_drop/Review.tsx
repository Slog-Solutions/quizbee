import React from 'react';
import type { QuestionReviewProps } from '../_shared/types';
import { GenericReview } from '../_shared/SharedComponents';
export const Review: React.FC<QuestionReviewProps> = (props) => <GenericReview {...props} />;
