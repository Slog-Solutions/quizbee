import React from 'react';
import type { QuestionEditorProps } from '../_shared/types';
import { MediaResponseEditor } from '../_shared/SharedComponents';
export const Editor: React.FC<QuestionEditorProps> = (props) => <MediaResponseEditor {...props} {...({ kind: "audio" })} />;
