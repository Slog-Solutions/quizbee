import React from 'react';
import type { QuestionEditorProps } from '../_shared/types';
import { HotspotEditor } from '../_shared/SharedComponents';
export const Editor: React.FC<QuestionEditorProps> = (props) => <HotspotEditor {...props} {...({})} />;
