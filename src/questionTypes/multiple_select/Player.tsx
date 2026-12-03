import React from 'react';
import type { QuestionPlayerProps } from '../_shared/types';
import { ChoicePlayer } from '../_shared/SharedComponents';
export const Player: React.FC<QuestionPlayerProps> = (props) => <ChoicePlayer {...props} {...({ allowMultiple: true })} />;
