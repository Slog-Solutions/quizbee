export const RESOURCE_TYPES = [
  'quiz',
  'lesson',
  'presentation',
  'course',
  'roleplay',
  'interactive_video',
  'flashcards',
  'passage',
  'worksheet',
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const RESOURCE_VISIBILITIES = [
  'private',
  'class',
  'school',
  'district',
  'org',
  'public',
  'verified',
] as const;

export type ResourceVisibility = (typeof RESOURCE_VISIBILITIES)[number];

export interface SlideItem {
  id: string;
  title: string;
  content: string;
  mediaUrl?: string;
  speakerNotes?: string;
}

export interface PassageItem {
  id: string;
  title: string;
  content: string;
  mediaUrl?: string;
}

export interface VideoPausePoint {
  id: string;
  timeSeconds: number;
  questionId: string;
  title?: string;
}

export interface InteractiveVideoData {
  url: string;
  durationSeconds?: number;
  pausePoints: VideoPausePoint[];
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint?: string;
  mediaUrl?: string;
}

export interface CollectionDTO {
  id: string;
  title: string;
  description?: string;
  ownerId: string;
  ownerName: string;
  orgId?: string;
  schoolId?: string;
  districtId?: string;
  visibility: 'private' | 'school' | 'district' | 'org' | 'public';
  resourceIds: string[];
  color?: string;
  createdAt?: string;
  updatedAt?: string;
}
