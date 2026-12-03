import React from 'react';
import type { QuestionPlayerProps } from '../_shared/types';
import { DropdownPlayer } from '../_shared/SharedComponents';
export const Player: React.FC<QuestionPlayerProps> = (props) => <DropdownPlayer {...props} {...({})} />;
