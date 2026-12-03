import React from 'react';
import type { QuestionPlayerProps } from '../_shared/types';
import { SlidePlayer } from '../_shared/SharedComponents';
export const Player: React.FC<QuestionPlayerProps> = (props) => <SlidePlayer {...props} {...({})} />;
