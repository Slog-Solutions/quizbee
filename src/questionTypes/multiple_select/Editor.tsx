import React from 'react';
import type { QuestionEditorProps } from '../_shared/types';
import { ChoiceEditor } from '../_shared/SharedComponents';
export const Editor: React.FC<QuestionEditorProps> = (props) => <ChoiceEditor {...props} {...({ allowMultiple: true })} />;
