import React from 'react';
import type { QuestionEditorProps } from '../_shared/types';
import { DragDropEditor } from '../_shared/SharedComponents';
export const Editor: React.FC<QuestionEditorProps> = (props) => <DragDropEditor {...props} {...({})} />;
