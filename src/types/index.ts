import type { UserRole, OrganizationType } from '../../shared/roles';
import type { TeacherRights } from '../../shared/permissions';
import type { OrgSubscription, PlanId } from '../../shared/plans';
export type { UserRole, OrganizationType } from '../../shared/roles';
export type { TeacherRights } from '../../shared/permissions';
export type { OrgSubscription, PlanId } from '../../shared/plans';

export interface User {
  id: string;
  name: string;
  email: string;
  loginId?: string;
  username?: string;
  avatar: string;
  role: UserRole;
  approvalStatus?: 'pending' | 'active' | 'suspended';
  teacherRights?: TeacherRights;
  orgId?: string;
  organizationId: string;
  organizationName: string;
  organizationType?: OrganizationType;
  gradeLevel?: string;
  isMinor?: boolean;
  hasUsedFreePlan?: boolean;
  department?: string;
  jobTitle?: string;
  status?: string;
  permissions?: string[];
}

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  domain?: string;
  city?: string;
  state?: string;
  settings?: {
    academicTerm?: string;
    brandColor?: string;
    allowSelfRegistration?: boolean;
    requireTeacherApproval?: boolean;
  };
  subscription?: OrgSubscription;
}

export interface ClassItem {
  id: string;
  name: string;
  subject: string;
  gradeLevel: string;
  ownerId: string;
  ownerName: string;
  coTeacherIds: string[];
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

export interface AssignmentItem {
  id: string;
  resourceId: string;
  resourceTitle: string;
  resourceType: ResourceType | string;
  assignedById: string;
  assignedByName: string;
  department: string;
  orgId?: string;
  classId?: string;
  className?: string;
  courseId?: string;
  assigneeId: string;
  assigneeName: string;
  assigneeEmail?: string;
  dueDate: string;
  mandatory: boolean;
  passingScorePercent?: number;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  scorePercent: number;
  completedAt?: string;
}

export interface AttemptItem {
  id: string;
  sessionId?: string;
  joinCode?: string;
  assignmentId?: string;
  courseId?: string;
  classId?: string;
  resourceId: string;
  resourceTitle?: string;
  participantId: string;
  userId?: string;
  name: string;
  email?: string;
  score: number;
  accuracyPercent: number;
  answers?: Record<string, any>;
  manualGrades?: Record<string, any>;
  needsManualGrading?: boolean;
  gradedById?: string;
  gradedAt?: string;
  status: 'in_progress' | 'completed';
  completedAt?: string;
  createdAt?: string;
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
  matchTarget?: string;
  category?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  explanation?: string;
  points: number;
  timeLimitSeconds: number;
  timeLimitSec?: number;
  mediaUrl?: string;
  media?: QuestionMedia;
  mediaType?: 'image' | 'video' | 'audio';
  slideContent?: string;
  standards?: string[];
  rubric?: string;
  config?: Record<string, any>;
  answerKey?: any;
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
  classId?: string;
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
  minScoreToUnlock?: number;
  estimatedMinutes: number;
}

export interface CourseModuleProgress {
  moduleId: string;
  resourceId: string;
  unlocked: boolean;
  completed: boolean;
  attempted: boolean;
  bestScore: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  organizationId: string;
  orgId?: string;
  classId?: string;
  ownerId?: string;
  ownerName?: string;
  modules: CourseModule[];
  subjects?: string[];
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
  moduleProgress?: CourseModuleProgress[];
  completedModules?: number;
  progressPercent?: number;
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
    needsManualGrading?: boolean;
    timeSpentSeconds: number;
  }>;
  isFinished: boolean;
  ready: boolean;
  answeredCount?: number;
}

export interface Session {
  id: string;
  joinCode: string;
  resourceId: string;
  resourceTitle: string;
  resourceType: ResourceType;
  hostId: string;
  hostName: string;
  classId?: string;
  mode: SessionMode;
  selfPlay?: boolean;
  assignmentId?: string;
  status: 'waiting' | 'in_progress' | 'completed';
  currentQuestionIndex: number;
  isPaused?: boolean;
  pausedAt?: string | null;
  questionStartedAt?: string | null;
  remainingSecondsOnPause?: number | null;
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
