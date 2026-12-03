import React from 'react';
import type { QuestionPlayerProps } from '../_shared/types';
import { DragDropPlayer } from '../_shared/SharedComponents';
export const Player: React.FC<QuestionPlayerProps> = (props) => <DragDropPlayer {...props} {...({})} />;
