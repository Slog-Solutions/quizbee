import React from 'react';
import type { QuestionPlayerProps } from '../_shared/types';
import { TextAnswerPlayer } from '../_shared/SharedComponents';
export const Player: React.FC<QuestionPlayerProps> = (props) => <TextAnswerPlayer {...props} {...({ multiline: true, placeholder: "Write your full explanation..." })} />;
