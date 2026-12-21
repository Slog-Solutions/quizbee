import type { UserRole } from './roles';
import { getPlanBlockedPermissions, type OrgSubscription } from './plans';

export const PERMISSIONS = [
  'org.admin',
  'org.users.read',
  'org.users.invite',
  'org.users.role',
  'org.users.authorize',
  'org.audit.read',
  'org.insights.read',
  'content.read',
  'content.create',
  'content.edit',
  'content.delete',
  'ai.generate',
  'course.read',
  'course.manage',
  'class.read',
  'class.manage',
  'class.join',
  'assignment.assign',
  'assignment.read_own',
  'session.host',
  'session.read',
  'report.read',
  'report.export',
  'grade.manual',
  'learn.participate',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export interface TeacherRights {
  canCreateQuizzes: boolean;
  canEditQuizzes: boolean;
  canManageCourses: boolean;
  canManageClasses: boolean;
  canAssignWork: boolean;
  canHostLiveSessions: boolean;
  canUseAiStudio: boolean;
  canViewReports: boolean;
}

export const DEFAULT_ACTIVE_TEACHER_RIGHTS: TeacherRights = {
  canCreateQuizzes: true,
  canEditQuizzes: true,
  canManageCourses: true,
  canManageClasses: true,
  canAssignWork: true,
  canHostLiveSessions: true,
  canUseAiStudio: true,
  canViewReports: true,
};

export const DEFAULT_PENDING_TEACHER_RIGHTS: TeacherRights = {
  canCreateQuizzes: false,
  canEditQuizzes: false,
  canManageCourses: false,
  canManageClasses: false,
  canAssignWork: false,
  canHostLiveSessions: false,
  canUseAiStudio: false,
  canViewReports: false,
};

export const TEACHER_RIGHT_TO_PERMISSIONS: Record<keyof TeacherRights, readonly Permission[]> = {
  canCreateQuizzes: ['content.create'],
  canEditQuizzes: ['content.edit', 'content.delete'],
  canManageCourses: ['course.manage'],
  canManageClasses: ['class.manage'],
  canAssignWork: ['assignment.assign'],
  canHostLiveSessions: ['session.host', 'session.read'],
  canUseAiStudio: ['ai.generate'],
  canViewReports: ['report.read', 'report.export', 'grade.manual'],
};

export const TEACHER_RIGHT_LABELS: Record<
  keyof TeacherRights,
  { label: string; description: string }
> = {
  canCreateQuizzes: {
    label: 'Create Quizzes & Activities',
    description: 'Create new quizzes, lessons, flashcards, and worksheets.',
  },
  canEditQuizzes: {
    label: 'Edit & Delete Quizzes',
    description: 'Modify questions, publish drafts, and delete authored activities.',
  },
  canManageCourses: {
    label: 'Manage Courses',
    description: 'Create and organize multi-module academic courses and unlock gates.',
  },
  canManageClasses: {
    label: 'Manage Classes & Rosters',
    description: 'Create classes, issue join codes, and manage student rosters.',
  },
  canAssignWork: {
    label: 'Assign Homework & Quizzes',
    description: 'Assign quizzes or lessons to classes and learners with due dates.',
  },
  canHostLiveSessions: {
    label: 'Host Live Sessions',
    description: 'Launch real-time instructor-led and student-paced live quiz rooms.',
  },
  canUseAiStudio: {
    label: 'Use AI Quiz Generator',
    description: 'Generate draft questions and study materials in Quizbee AI Studio.',
  },
  canViewReports: {
    label: 'View Reports & Manual Grade',
    description: 'Inspect session analytics, grade open responses, and export CSVs.',
  },
};

export const TEACHER_BASE_PERMISSIONS: readonly Permission[] = [
  'content.read',
  'course.read',
  'class.read',
  'learn.participate',
];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  admin: PERMISSIONS,
  teacher: [
    ...TEACHER_BASE_PERMISSIONS,
    'content.create',
    'content.edit',
    'content.delete',
    'ai.generate',
    'course.manage',
    'class.manage',
    'assignment.assign',
    'session.host',
    'session.read',
    'report.read',
    'report.export',
    'grade.manual',
  ],
  learner: [
    'content.read',
    'course.read',
    'class.join',
    'assignment.read_own',
    'learn.participate',
  ],
};

export function computeEffectivePermissions(user?: {
  role?: UserRole | string | null;
  approvalStatus?: string | null;
  teacherRights?: Partial<TeacherRights> | null;
  permissions?: readonly string[] | null;
  subscription?: Partial<OrgSubscription> | null;
} | null): Permission[] {
  if (!user?.role) return [];

  const applyPlanCaps = (perms: Permission[]): Permission[] => {
    const blocked = getPlanBlockedPermissions(user.subscription);
    if (blocked.size === 0) return perms;
    return perms.filter((p) => !blocked.has(p));
  };

  if (user.role === 'admin') return applyPlanCaps([...PERMISSIONS]);
  if (user.role === 'learner') return [...ROLE_PERMISSIONS.learner];
  if (user.role !== 'teacher') return [];

  if (user.approvalStatus === 'suspended' || user.approvalStatus === 'pending') {
    return [...TEACHER_BASE_PERMISSIONS];
  }

  const rights = user.teacherRights;
  if (!rights) {
    return applyPlanCaps([...ROLE_PERMISSIONS.teacher]);
  }

  const set = new Set<Permission>(TEACHER_BASE_PERMISSIONS);
  (Object.keys(TEACHER_RIGHT_TO_PERMISSIONS) as Array<keyof TeacherRights>).forEach((key) => {
    if (rights[key]) {
      for (const p of TEACHER_RIGHT_TO_PERMISSIONS[key]) {
        set.add(p);
      }
    }
  });
  return applyPlanCaps(Array.from(set));
}

export function hasPermission(
  roleOrUser:
    | UserRole
    | undefined
    | null
    | {
        role?: UserRole | string | null;
        approvalStatus?: string | null;
        teacherRights?: Partial<TeacherRights> | null;
        permissions?: readonly string[] | null;
        subscription?: Partial<OrgSubscription> | null;
      },
  permission: Permission
): boolean {
  if (!roleOrUser) return false;
  if (typeof roleOrUser === 'string') {
    if (!(roleOrUser in ROLE_PERMISSIONS)) return false;
    return ROLE_PERMISSIONS[roleOrUser].includes(permission);
  }
  if (Array.isArray(roleOrUser.permissions)) {
    return roleOrUser.permissions.includes(permission);
  }
  return computeEffectivePermissions(roleOrUser).includes(permission);
}
