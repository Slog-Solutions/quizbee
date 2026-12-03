import type { UserRole, OrganizationType } from '../../shared/roles';
export type { UserRole, CorporateRole, EducationRole, OrganizationType } from '../../shared/roles';

export interface User {
  id: string;
  name: string;
  email: string;
  loginId?: string;
  username?: string;
  avatar: string;
  role: UserRole;
  orgId?: string;
  organizationId: string;
  organizationName: string;
  organizationType?: OrganizationType;
  schoolIds?: string[];
  districtId?: string | null;
  gradeLevel?: string;
  isMinor?: boolean;
  department?: string;
  jobTitle?: string;
  permissions?: string[];
}

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  parentOrgId?: string | null;
  plan?: string;
  domain?: string;
  city?: string;
  state?: string;
}

export interface ClassItem {
  id: string;
  name: string;
  subject: string;
  gradeLevel: string;
  ownerId: string;
  ownerName: string;
  coTeacherIds: string[];
  schoolId?: string;
  districtId?: string;
  orgId?: string;
  joinCode: string;
  color: string;
  roster: {
    userId: string;
    name: string;
    username?: string;
    email?: string;
    joinedAt?: string;
  }[];
  source: string;
  archived: boolean;
}

export interface StandardItem {
  id: string;
  code: string;
  framework: 'CCSS' | 'NGSS' | 'TEKS' | 'STATE';
  subject: string;
  gradeLevel: string;
  domain: string;
  description: string;
}

export interface StudentProfile {
  id?: string;
  userId: string;
  avatar: string;
  coins: number;
  xp: number;
  streakDays: number;
  unlockedAvatars?: string[];
}

export interface AccommodationProfile {
  id?: string;
  userId: string;
  dyslexiaFont: boolean;
  fontScale: number;
  highContrast: boolean;
  focusMode: boolean;
  readAloud: boolean;
  extraTimeMultiplier: number;
  reducedOptions: boolean;
}

import type { QuestionType, QuestionMedia } from '../../shared/questionTypes';
import type {
  ResourceType,
  ResourceVisibility,
  SlideItem,
  PassageItem,
  InteractiveVideoData,
  FlashcardItem,
  CollectionDTO,
} from '../../shared/resourceTypes';

export type {
  QuestionType,
  QuestionMedia,
  QuestionPayload,
  SubmissionResponse,
  QuestionTypeMeta,
} from '../../shared/questionTypes';
export type {
  ResourceType,
  ResourceVisibility,
  SlideItem,
  PassageItem,
  InteractiveVideoData,
  VideoPausePoint,
  FlashcardItem,
  CollectionDTO as CollectionItem,
} from '../../shared/resourceTypes';

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect?: boolean;
  matchTarget?: string; // Legacy matching questions
  category?: string; // Legacy categorize questions
}

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  explanation?: string;
  points: number;
  timeLimitSeconds: number; // 0 for unlimited
  timeLimitSec?: number;
  mediaUrl?: string;
  media?: QuestionMedia;
  mediaType?: 'image' | 'video' | 'audio';
  slideContent?: string; // Markdown/HTML content for slide blocks
  standards?: string[];
  rubric?: string;
  config?: Record<string, any>;
  answerKey?: any;
  // Server-projected public fields for scrambled interactive types
  matchTargets?: string[];
  categories?: string[];
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  type: ResourceType;
  ownerId: string;
  ownerName: string;
  organizationId: string;
  orgId?: string;
  schoolId?: string;
  districtId?: string;
  visibility?: ResourceVisibility;
  status: 'draft' | 'published';
  tags: string[];
  subjects?: string[];
  grades?: string[];
  standards?: string[];
  forkedFromId?: string | null;
  coverImage?: string;
  slides?: SlideItem[];
  passages?: PassageItem[];
  video?: InteractiveVideoData;
  flashcards?: FlashcardItem[];
  questions: Question[];
  createdAt: string;
  updatedAt: string;
  estimatedMinutes: number;
  complianceRequired?: boolean;
  passingScorePercent?: number;
}

export interface CourseModule {
  id: string;
  title: string;
  resourceId: string;
  resourceType: ResourceType;
  order: number;
  minScoreToUnlock?: number; // e.g. 80% to unlock next
  estimatedMinutes: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  organizationId: string;
  modules: CourseModule[];
  targetDepartments: string[];
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
}

export interface Group {
  id: string;
  name: string;
  code: string;
  department: string;
  description: string;
  color: string;
  memberCount: number;
  members: {
    id: string;
    name: string;
    email: string;
    role: string;
    joinedAt: string;
  }[];
  createdAt: string;
}

export type { SessionMode, GameMode } from '../../shared/gameModes';
import type { SessionMode } from '../../shared/gameModes';

export interface ParticipantState {
  id: string;
  userId?: string;
  name: string;
  avatar: string;
  email?: string;
  joinedAt?: string;
  score: number;
  streak: number;
  accuracyPercent: number;
  currentQuestionIndex: number;
  answers: Record<string, {
    questionId: string;
    selectedOptionIds: string[];
    textAnswer?: string;
    isCorrect: boolean;
    pointsEarned: number;
    timeSpentSeconds: number;
  }>;
  isFinished: boolean;
  ready: boolean;
}

export interface Session {
  id: string;
  joinCode: string;
  resourceId: string;
  resourceTitle: string;
  resourceType: ResourceType;
  hostId: string;
  hostName: string;
  mode: SessionMode;
  status: 'waiting' | 'in_progress' | 'completed';
  currentQuestionIndex: number;
  showQuestionAnswers: boolean;
  showLeaderboard: boolean;
  participants: Record<string, ParticipantState>;
  settings: {
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    showMemesAndSounds: boolean;
    timerMultiplier: number;
    passPercentRequired?: number;
    deadline?: string;
  };
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
}

export interface Report {
  id: string;
  sessionId: string;
  resourceId: string;
  resourceTitle: string;
  resourceType: ResourceType;
  mode: SessionMode;
  totalParticipants: number;
  completionRate: number;
  averageScorePercent: number;
  averageResponseTimeSeconds: number;
  createdAt: string;
  participants: {
    id: string;
    name: string;
    email: string;
    score: number;
    accuracyPercent: number;
    status: 'completed' | 'in_progress' | 'unopened';
    completedAt?: string;
  }[];
  questionBreakdown: {
    questionId: string;
    prompt: string;
    type: QuestionType;
    correctPercent: number;
    averageTimeSeconds: number;
    distractorCounts: Record<string, number>;
  }[];
}

export interface RoleplayScenario {
  id: string;
  title: string;
  category: 'sales' | 'leadership' | 'support' | 'compliance';
  description: string;
  personaName: string;
  personaRole: string;
  personaAvatar: string;
  scenarioContext: string;
  evaluationRubric: {
    criteria: string;
    weight: number;
    description: string;
  }[];
  initialMessage: string;
}

export interface Article {
  slug: string;
  title: string;
  category: string;
  summary: string;
  readTime: string;
  publishedDate: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  coverImage: string;
  content: string[];
  tags: string[];
}

export interface Webinar {
  slug: string;
  title: string;
  category: string;
  description: string;
  date: string;
  duration: string;
  speaker: {
    name: string;
    title: string;
    company: string;
    avatar: string;
  };
  status: 'upcoming' | 'on_demand';
  videoUrl?: string;
  keyTakeaways: string[];
}
