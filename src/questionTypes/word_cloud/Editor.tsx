import React from 'react';
import type { QuestionEditorProps } from '../_shared/types';
import { TextAnswerEditor } from '../_shared/SharedComponents';
export const Editor: React.FC<QuestionEditorProps> = (props) => <TextAnswerEditor {...props} {...({ mode: "word_cloud" })} />;
