import React from 'react';
import type { QuestionPlayerProps } from '../_shared/types';
import { MediaResponsePlayer } from '../_shared/SharedComponents';
export const Player: React.FC<QuestionPlayerProps> = (props) => <MediaResponsePlayer {...props} {...({ kind: "audio" })} />;
