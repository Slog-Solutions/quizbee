import type { QuestionType } from '../../shared/questionTypes';
import type { QuestionTypePlugin } from './_shared/types';

import { meta as multipleChoiceMeta } from './multiple_choice/meta';
import { Editor as multipleChoiceEditor } from './multiple_choice/Editor';
import { Player as multipleChoicePlayer } from './multiple_choice/Player';
import { Review as multipleChoiceReview } from './multiple_choice/Review';

import { meta as multipleSelectMeta } from './multiple_select/meta';
import { Editor as multipleSelectEditor } from './multiple_select/Editor';
import { Player as multipleSelectPlayer } from './multiple_select/Player';
import { Review as multipleSelectReview } from './multiple_select/Review';

import { meta as trueFalseMeta } from './true_false/meta';
import { Editor as trueFalseEditor } from './true_false/Editor';
import { Player as trueFalsePlayer } from './true_false/Player';
import { Review as trueFalseReview } from './true_false/Review';

import { meta as shortTextMeta } from './short_text/meta';
import { Editor as shortTextEditor } from './short_text/Editor';
import { Player as shortTextPlayer } from './short_text/Player';
import { Review as shortTextReview } from './short_text/Review';

import { meta as pollMeta } from './poll/meta';
import { Editor as pollEditor } from './poll/Editor';
import { Player as pollPlayer } from './poll/Player';
import { Review as pollReview } from './poll/Review';

import { meta as wordCloudMeta } from './word_cloud/meta';
import { Editor as wordCloudEditor } from './word_cloud/Editor';
import { Player as wordCloudPlayer } from './word_cloud/Player';
import { Review as wordCloudReview } from './word_cloud/Review';

import { meta as reorderMeta } from './reorder/meta';
import { Editor as reorderEditor } from './reorder/Editor';
import { Player as reorderPlayer } from './reorder/Player';
import { Review as reorderReview } from './reorder/Review';

import { meta as matchingMeta } from './matching/meta';
import { Editor as matchingEditor } from './matching/Editor';
import { Player as matchingPlayer } from './matching/Player';
import { Review as matchingReview } from './matching/Review';

import { meta as categorizeMeta } from './categorize/meta';
import { Editor as categorizeEditor } from './categorize/Editor';
import { Player as categorizePlayer } from './categorize/Player';
import { Review as categorizeReview } from './categorize/Review';

import { meta as slideMeta } from './slide/meta';
import { Editor as slideEditor } from './slide/Editor';
import { Player as slidePlayer } from './slide/Player';
import { Review as slideReview } from './slide/Review';

import { meta as fillBlankMeta } from './fill_blank/meta';
import { Editor as fillBlankEditor } from './fill_blank/Editor';
import { Player as fillBlankPlayer } from './fill_blank/Player';
import { Review as fillBlankReview } from './fill_blank/Review';

import { meta as dropdownMeta } from './dropdown/meta';
import { Editor as dropdownEditor } from './dropdown/Editor';
import { Player as dropdownPlayer } from './dropdown/Player';
import { Review as dropdownReview } from './dropdown/Review';

import { meta as mathResponseMeta } from './math_response/meta';
import { Editor as mathResponseEditor } from './math_response/Editor';
import { Player as mathResponsePlayer } from './math_response/Player';
import { Review as mathResponseReview } from './math_response/Review';

import { meta as hotspotMeta } from './hotspot/meta';
import { Editor as hotspotEditor } from './hotspot/Editor';
import { Player as hotspotPlayer } from './hotspot/Player';
import { Review as hotspotReview } from './hotspot/Review';

import { meta as labelingMeta } from './labeling/meta';
import { Editor as labelingEditor } from './labeling/Editor';
import { Player as labelingPlayer } from './labeling/Player';
import { Review as labelingReview } from './labeling/Review';

import { meta as dragDropMeta } from './drag_drop/meta';
import { Editor as dragDropEditor } from './drag_drop/Editor';
import { Player as dragDropPlayer } from './drag_drop/Player';
import { Review as dragDropReview } from './drag_drop/Review';

import { meta as graphingMeta } from './graphing/meta';
import { Editor as graphingEditor } from './graphing/Editor';
import { Player as graphingPlayer } from './graphing/Player';
import { Review as graphingReview } from './graphing/Review';

import { meta as openEndedMeta } from './open_ended/meta';
import { Editor as openEndedEditor } from './open_ended/Editor';
import { Player as openEndedPlayer } from './open_ended/Player';
import { Review as openEndedReview } from './open_ended/Review';

import { meta as drawMeta } from './draw/meta';
import { Editor as drawEditor } from './draw/Editor';
import { Player as drawPlayer } from './draw/Player';
import { Review as drawReview } from './draw/Review';

import { meta as audioResponseMeta } from './audio_response/meta';
import { Editor as audioResponseEditor } from './audio_response/Editor';
import { Player as audioResponsePlayer } from './audio_response/Player';
import { Review as audioResponseReview } from './audio_response/Review';

import { meta as videoResponseMeta } from './video_response/meta';
import { Editor as videoResponseEditor } from './video_response/Editor';
import { Player as videoResponsePlayer } from './video_response/Player';
import { Review as videoResponseReview } from './video_response/Review';

export const QUESTION_TYPE_REGISTRY: Record<QuestionType, QuestionTypePlugin> = {
  multiple_choice: { meta: multipleChoiceMeta, Editor: multipleChoiceEditor, Player: multipleChoicePlayer, Review: multipleChoiceReview },
  multiple_select: { meta: multipleSelectMeta, Editor: multipleSelectEditor, Player: multipleSelectPlayer, Review: multipleSelectReview },
  true_false: { meta: trueFalseMeta, Editor: trueFalseEditor, Player: trueFalsePlayer, Review: trueFalseReview },
  short_text: { meta: shortTextMeta, Editor: shortTextEditor, Player: shortTextPlayer, Review: shortTextReview },
  poll: { meta: pollMeta, Editor: pollEditor, Player: pollPlayer, Review: pollReview },
  word_cloud: { meta: wordCloudMeta, Editor: wordCloudEditor, Player: wordCloudPlayer, Review: wordCloudReview },
  reorder: { meta: reorderMeta, Editor: reorderEditor, Player: reorderPlayer, Review: reorderReview },
  matching: { meta: matchingMeta, Editor: matchingEditor, Player: matchingPlayer, Review: matchingReview },
  categorize: { meta: categorizeMeta, Editor: categorizeEditor, Player: categorizePlayer, Review: categorizeReview },
  slide: { meta: slideMeta, Editor: slideEditor, Player: slidePlayer, Review: slideReview },
  fill_blank: { meta: fillBlankMeta, Editor: fillBlankEditor, Player: fillBlankPlayer, Review: fillBlankReview },
  dropdown: { meta: dropdownMeta, Editor: dropdownEditor, Player: dropdownPlayer, Review: dropdownReview },
  math_response: { meta: mathResponseMeta, Editor: mathResponseEditor, Player: mathResponsePlayer, Review: mathResponseReview },
  hotspot: { meta: hotspotMeta, Editor: hotspotEditor, Player: hotspotPlayer, Review: hotspotReview },
  labeling: { meta: labelingMeta, Editor: labelingEditor, Player: labelingPlayer, Review: labelingReview },
  drag_drop: { meta: dragDropMeta, Editor: dragDropEditor, Player: dragDropPlayer, Review: dragDropReview },
  graphing: { meta: graphingMeta, Editor: graphingEditor, Player: graphingPlayer, Review: graphingReview },
  open_ended: { meta: openEndedMeta, Editor: openEndedEditor, Player: openEndedPlayer, Review: openEndedReview },
  draw: { meta: drawMeta, Editor: drawEditor, Player: drawPlayer, Review: drawReview },
  audio_response: { meta: audioResponseMeta, Editor: audioResponseEditor, Player: audioResponsePlayer, Review: audioResponseReview },
  video_response: { meta: videoResponseMeta, Editor: videoResponseEditor, Player: videoResponsePlayer, Review: videoResponseReview },
};

export const QUESTION_TYPE_PLUGINS = Object.values(QUESTION_TYPE_REGISTRY);
