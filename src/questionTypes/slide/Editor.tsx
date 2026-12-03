import React from 'react';
import type { QuestionEditorProps } from '../_shared/types';
import { SlideEditor } from '../_shared/SharedComponents';
export const Editor: React.FC<QuestionEditorProps> = (props) => <SlideEditor {...props} {...({})} />;
