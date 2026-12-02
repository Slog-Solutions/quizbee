export const CORPORATE_ROLES = ['admin', 'trainer', 'manager', 'learner'] as const;
export const EDUCATION_ROLES = ['teacher', 'student', 'school_admin', 'district_admin'] as const;
export const ALL_ROLES = [...CORPORATE_ROLES, ...EDUCATION_ROLES] as const;

export type CorporateRole = (typeof CORPORATE_ROLES)[number];
export type EducationRole = (typeof EDUCATION_ROLES)[number];
export type UserRole = (typeof ALL_ROLES)[number];

export type OrganizationType = 'business' | 'school' | 'district';

export const ROLE_PORTAL: Record<UserRole, string> = {
  admin: '/admin',
  trainer: '/trainer',
  manager: '/manager',
  learner: '/learn',
  teacher: '/teacher',
  student: '/student',
  school_admin: '/school-admin',
  district_admin: '/district-admin',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Organization Admin',
  trainer: 'Trainer / Author',
  manager: 'Department Manager',
  learner: 'Employee / Learner',
  teacher: 'Teacher',
  student: 'Student',
  school_admin: 'School Admin',
  district_admin: 'District Admin',
};

export const ROLE_BADGE: Record<UserRole, string> = {
  admin: 'bg-rose-100 text-rose-800 border-rose-300',
  trainer: 'bg-purple-100 text-purple-800 border-purple-300',
  manager: 'bg-amber-100 text-amber-800 border-amber-300',
  learner: 'bg-blue-100 text-blue-800 border-blue-300',
  teacher: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  student: 'bg-sky-100 text-sky-800 border-sky-300',
  school_admin: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  district_admin: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
};

export function isValidRole(role: string): role is UserRole {
  return (ALL_ROLES as readonly string[]).includes(role);
}
