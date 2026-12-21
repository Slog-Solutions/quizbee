export const PLAN_IDS = ['free', 'basic', 'standard', 'pro'] as const;
export const PAID_PLAN_IDS = ['basic', 'standard', 'pro'] as const;

export type PlanId = (typeof PLAN_IDS)[number];
export type PaidPlanId = (typeof PAID_PLAN_IDS)[number];

export interface SubscriptionLimits {
  quizzes: number;
  classes: number;
  courses: number;
  sessions: number;
  assignments: number;
}

export interface SubscriptionUsage {
  quizzes: number;
  classes: number;
  courses: number;
  sessions: number;
  assignments: number;
}

export interface SubscriptionFeatures {
  allowCourses: boolean;
  allowCsvExport: boolean;
  allowAiCourseBuilder: boolean;
  allowAiReportInsights: boolean;
}

export interface PlanPurchaseRecord {
  id: string;
  planId: PlanId;
  planName: string;
  priceInr: number;
  purchasedById?: string;
  purchasedByEmail?: string;
  paymentMethod?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  purchasedAt: string;
}

export interface OrgSubscription {
  planId: PlanId;
  planName: string;
  priceInr: number;
  status: 'active' | 'exhausted';
  purchasedAt: string;
  limits: SubscriptionLimits;
  usage: SubscriptionUsage;
  features: SubscriptionFeatures;
  freePlanClaimed?: boolean;
  purchaseHistory?: PlanPurchaseRecord[];
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  title: string;
  priceInr: number;
  priceLabel: string;
  badge: string;
  recommended?: boolean;
  isFree?: boolean;
  description: string;
  limits: SubscriptionLimits;
  features: SubscriptionFeatures;
  includedItems: string[];
  lockedItems: string[];
}

export const PLAN_CATALOG: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free Starter',
    title: 'Free Starter Pack',
    priceInr: 0,
    priceLabel: '₹0',
    badge: 'Try Free',
    isFree: true,
    description: 'Sample Quizbee with starter limits across quizzes, classes, assignments, and courses.',
    limits: {
      quizzes: 5,
      classes: 2,
      courses: 1,
      sessions: 5,
      assignments: 8,
    },
    features: {
      allowCourses: true,
      allowCsvExport: false,
      allowAiCourseBuilder: false,
      allowAiReportInsights: false,
    },
    includedItems: [
      '5 Quiz & AI Quiz Generations',
      '2 Classes & Join Codes',
      '1 Starter Course + 8 Assignments',
      '5 Live Classroom Sessions',
      'All 21 Question Types + QR Join',
    ],
    lockedItems: [
      'One-time starter allowance only',
      'CSV Report Export (Standard+)',
      'AI Full-Course & Insights (Pro)',
    ],
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    title: 'Basic Plan',
    priceInr: 999,
    priceLabel: '₹999',
    badge: 'Starter Pack',
    description: 'Essential toolkit for individual teachers & coaching classes.',
    limits: {
      quizzes: 35,
      classes: 5,
      courses: 3,
      sessions: 25,
      assignments: 60,
    },
    features: {
      allowCourses: true,
      allowCsvExport: false,
      allowAiCourseBuilder: false,
      allowAiReportInsights: false,
    },
    includedItems: [
      '35 Quiz & AI Quiz Generations',
      '5 Classes & Join Code Rosters',
      '3 Courses & 60 Assignments',
      '25 Live Classroom Quiz Sessions',
      'All 21 Question Types + QR Join',
    ],
    lockedItems: [
      'Official CSV Report Export (Standard+)',
      'AI Full-Course & Remedial Builder (Pro)',
    ],
  },
  standard: {
    id: 'standard',
    name: 'Standard',
    title: 'Standard Plan',
    priceInr: 2499,
    priceLabel: '₹2,499',
    badge: 'Most Popular',
    recommended: true,
    description: 'Built for departments, tuition centers, and growing schools.',
    limits: {
      quizzes: 120,
      classes: 15,
      courses: 12,
      sessions: 100,
      assignments: 500,
    },
    features: {
      allowCourses: true,
      allowCsvExport: true,
      allowAiCourseBuilder: false,
      allowAiReportInsights: false,
    },
    includedItems: [
      '120 Quiz & AI Quiz Generations',
      '15 Classes & Student Rosters',
      '12 Structured Multi-Module Courses',
      '100 Live Sessions & 500 Assignments',
      'Official CSV Report Exports Unlocked',
    ],
    lockedItems: [
      'AI 1-Click Full Course Builder (Pro)',
      'AI Report Gap Analysis & Remedial Quiz (Pro)',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    title: 'Pro Plan',
    priceInr: 4999,
    priceLabel: '₹4,999',
    badge: 'Full Campus Suite',
    description: 'High-volume AI automation & campus-wide course and assessment capacity.',
    limits: {
      quizzes: 500,
      classes: 50,
      courses: 50,
      sessions: 500,
      assignments: 2500,
    },
    features: {
      allowCourses: true,
      allowCsvExport: true,
      allowAiCourseBuilder: true,
      allowAiReportInsights: true,
    },
    includedItems: [
      '500 Quiz & AI Quiz Generations',
      '50 Classes & Full Campus Admin Controls',
      '50 Multi-Module Courses + Prerequisite Gates',
      '500 Live Sessions & 2,500 Assignments',
      'AI Full-Course Builder, Report Insights & CSV Exports',
    ],
    lockedItems: [],
  },
};

export const PLAN_LIST: PlanDefinition[] = [
  PLAN_CATALOG.free,
  PLAN_CATALOG.basic,
  PLAN_CATALOG.standard,
  PLAN_CATALOG.pro,
];

export const PAID_PLAN_LIST: PlanDefinition[] = [
  PLAN_CATALOG.basic,
  PLAN_CATALOG.standard,
  PLAN_CATALOG.pro,
];

export function isValidPlanId(val: unknown): val is PlanId {
  return typeof val === 'string' && (PLAN_IDS as readonly string[]).includes(val);
}

export function isPaidPlanId(val: unknown): val is PaidPlanId {
  return typeof val === 'string' && (PAID_PLAN_IDS as readonly string[]).includes(val);
}

export function getPlanDefinition(planId?: string | null): PlanDefinition {
  if (isValidPlanId(planId)) return PLAN_CATALOG[planId];
  return PLAN_CATALOG.pro;
}

export function createInitialSubscription(
  planId: PlanId = 'pro',
  meta?: {
    id?: string;
    purchasedById?: string;
    purchasedByEmail?: string;
    paymentMethod?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    freePlanClaimed?: boolean;
  }
): OrgSubscription {
  const plan = getPlanDefinition(planId);
  const now = new Date().toISOString();
  return {
    planId: plan.id,
    planName: plan.name,
    priceInr: plan.priceInr,
    status: 'active',
    purchasedAt: now,
    limits: { ...plan.limits },
    usage: {
      quizzes: 0,
      classes: 0,
      courses: 0,
      sessions: 0,
      assignments: 0,
    },
    features: { ...plan.features },
    freePlanClaimed: Boolean(meta?.freePlanClaimed || planId === 'free'),
    purchaseHistory: meta
      ? [
          {
            id: meta.id || `pur_${Date.now().toString(36)}`,
            planId: plan.id,
            planName: plan.name,
            priceInr: plan.priceInr,
            purchasedById: meta.purchasedById,
            purchasedByEmail: meta.purchasedByEmail,
            paymentMethod: meta.paymentMethod || (planId === 'free' ? 'Free Starter Activation' : 'Razorpay'),
            razorpayOrderId: meta.razorpayOrderId,
            razorpayPaymentId: meta.razorpayPaymentId,
            purchasedAt: now,
          },
        ]
      : [],
  };
}

export function isSubscriptionExhausted(sub?: Partial<OrgSubscription> | null): boolean {
  if (!sub) return false;
  if (sub.status === 'exhausted') return true;
  const quizLimit = Number(sub.limits?.quizzes ?? 0);
  const quizUsed = Number(sub.usage?.quizzes ?? 0);
  return quizLimit > 0 && quizUsed >= quizLimit;
}

export function getRemainingQuota(
  sub: Partial<OrgSubscription> | null | undefined,
  metric: keyof SubscriptionLimits
): number {
  if (!sub?.limits) return 0;
  const limit = Number(sub.limits[metric] ?? 0);
  const used = Number(sub.usage?.[metric] ?? 0);
  return Math.max(0, limit - used);
}

export const LOCKED_ON_EXHAUSTION_PERMISSIONS = new Set<string>([
  'content.create',
  'content.edit',
  'content.delete',
  'ai.generate',
  'course.manage',
  'class.manage',
  'assignment.assign',
  'session.host',
  'report.export',
  'grade.manual',
]);

export function getPlanBlockedPermissions(sub?: Partial<OrgSubscription> | null): Set<string> {
  if (!sub) return new Set();
  if (isSubscriptionExhausted(sub)) {
    return new Set(LOCKED_ON_EXHAUSTION_PERMISSIONS);
  }
  const blocked = new Set<string>();
  if (sub.features && !sub.features.allowCourses) {
    blocked.add('course.manage');
  }
  if (sub.features && !sub.features.allowCsvExport) {
    blocked.add('report.export');
  }
  return blocked;
}

export function getPlanTeacherRights(planId: PlanId) {
  const plan = getPlanDefinition(planId);
  return {
    canCreateQuizzes: true,
    canEditQuizzes: true,
    canManageCourses: plan.features.allowCourses,
    canManageClasses: true,
    canAssignWork: true,
    canHostLiveSessions: true,
    canUseAiStudio: true,
    canViewReports: true,
  };
}
