import { SEED_USERS, SEED_RESOURCES, SEED_COURSES, SEED_GROUPS, SEED_REPORTS } from '../data/seedData.js';

/**
 * Centralized Store / Repository Layer
 * Abstracts in-memory state when MongoDB is not running locally,
 * ensuring all routes share a single consistent source of truth.
 */
export const store = {
  users: [...SEED_USERS],
  resources: [...SEED_RESOURCES],
  courses: [...SEED_COURSES],
  groups: [...SEED_GROUPS],
  reports: [...SEED_REPORTS],
  assignments: [
    {
      id: 'asgn_1',
      resourceId: 'res_sec_2026',
      resourceTitle: 'SOC 2 Type II & Cybersecurity Fundamentals (2026 Edition)',
      resourceType: 'quiz',
      assignedById: 'usr_manager_1',
      assignedByName: 'Elena Rostova',
      department: 'Engineering',
      assigneeId: 'usr_learner_1',
      assigneeName: 'Alex Rivera',
      assigneeEmail: 'learner@quizbee.com',
      dueDate: '2026-12-15',
      mandatory: true,
      status: 'pending',
      scorePercent: 0,
      createdAt: '2026-11-20T09:00:00Z',
    },
    {
      id: 'asgn_2',
      resourceId: 'res_onboard_1',
      resourceTitle: 'Acme Cloud Engineering Architecture & Onboarding',
      resourceType: 'lesson',
      assignedById: 'usr_manager_1',
      assignedByName: 'Elena Rostova',
      department: 'Engineering',
      assigneeId: 'usr_learner_1',
      assigneeName: 'Alex Rivera',
      assigneeEmail: 'learner@quizbee.com',
      dueDate: '2026-12-20',
      mandatory: false,
      status: 'completed',
      scorePercent: 94,
      completedAt: '2026-11-22T14:15:00Z',
      createdAt: '2026-11-10T09:00:00Z',
    },
  ],
};
