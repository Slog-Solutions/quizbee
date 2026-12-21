export const ALL_ROLES = ['admin', 'teacher', 'learner'] as const;

export type UserRole = (typeof ALL_ROLES)[number];

export type OrganizationType = 'school' | 'college';

export const ROLE_PORTAL: Record<UserRole, string> = {
  admin: '/admin',
  teacher: '/teacher',
  learner: '/learn',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Administrator',
  teacher: 'Teacher',
  learner: 'Learner',
};

export const ROLE_BADGE: Record<UserRole, string> = {
  admin: 'bg-rose-100 text-rose-800 border-rose-300',
  teacher: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  learner: 'bg-sky-100 text-sky-800 border-sky-300',
};

export function isValidRole(role: string): role is UserRole {
  return (ALL_ROLES as readonly string[]).includes(role);
}
