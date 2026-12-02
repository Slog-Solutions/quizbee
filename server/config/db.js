import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { Course } from '../models/Course.js';
import { Group } from '../models/Group.js';
import { Session } from '../models/Session.js';
import { Report } from '../models/Report.js';
import { Assignment } from '../models/Assignment.js';
import { AuditEvent } from '../models/AuditEvent.js';
import { Organization } from '../models/Organization.js';
import { Class } from '../models/Class.js';
import { Standard } from '../models/Standard.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { AccommodationProfile } from '../models/AccommodationProfile.js';
import { runMigrateV2 } from '../scripts/migrate-v2.js';
import {
  SEED_USERS,
  SEED_EDU_USERS,
  SEED_ORGANIZATIONS,
  SEED_CLASSES,
  SEED_EDU_RESOURCES,
  SEED_STANDARDS,
  SEED_STUDENT_PROFILES,
  SEED_ACCOMMODATION_PROFILES,
  SEED_RESOURCES,
  SEED_COURSES,
  SEED_GROUPS,
  SEED_SESSIONS,
  SEED_REPORTS,
} from '../data/seedData.js';

dotenv.config();

let isConnected = false;
let memoryServer = null;
let memoryDbPath = null;

const SEED_ASSIGNMENTS = [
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
  },
];

export function shouldAutoSeed() {
  if (process.env.ALLOW_DEMO_SEED === 'true') return true;
  if (process.env.NODE_ENV === 'production') return false;
  if (process.env.DISABLE_AUTO_SEED === 'true') return false;
  return true;
}

export function resolveSafeMongoTmpDir(prefix = 'dev') {
  try {
    const tmpStat = fs.statfsSync(os.tmpdir());
    const freeBytes = Number(tmpStat.bavail) * Number(tmpStat.bsize);
    if (freeBytes >= 512 * 1024 * 1024) {
      return null; // Default os.tmpdir() has plenty of space
    }
  } catch {
    // Fall through to workspace drive check if statfsSync fails
  }

  const fallbackDir = path.join(
    process.cwd(),
    '.tmp-mongo',
    `${prefix}-${process.pid}-${Date.now()}`
  );
  fs.mkdirSync(fallbackDir, { recursive: true });
  return fallbackDir;
}

async function upsertSeed(Model, docs, keyField = 'id') {
  if (!docs || docs.length === 0) return;
  const ops = docs.map((doc) => ({
    updateOne: {
      filter: { [keyField]: doc[keyField] },
      update: { $setOnInsert: doc },
      upsert: true,
    },
  }));
  await Model.bulkWrite(ops, { ordered: false });
}

export async function seedDatabaseIdempotent() {
  const preparedUsers = [...SEED_USERS, ...SEED_EDU_USERS].map((u) => {
    const copy = { ...u };
    delete copy.password;
    return copy;
  });

  await upsertSeed(Organization, SEED_ORGANIZATIONS, 'id');
  await upsertSeed(User, preparedUsers, 'id');
  await upsertSeed(Resource, [...SEED_RESOURCES, ...SEED_EDU_RESOURCES], 'id');
  await upsertSeed(Course, SEED_COURSES, 'id');
  await upsertSeed(Group, SEED_GROUPS, 'id');
  await upsertSeed(Class, SEED_CLASSES, 'id');
  await upsertSeed(Standard, SEED_STANDARDS, 'id');
  await upsertSeed(StudentProfile, SEED_STUDENT_PROFILES, 'id');
  await upsertSeed(AccommodationProfile, SEED_ACCOMMODATION_PROFILES, 'id');
  await upsertSeed(Session, Object.values(SEED_SESSIONS), 'joinCode');
  await upsertSeed(Report, SEED_REPORTS, 'id');
  await upsertSeed(Assignment, SEED_ASSIGNMENTS, 'id');
  await upsertSeed(
    AuditEvent,
    [
      {
        id: 'aud_init_1',
        event: 'RBAC Policy Initialized',
        details: 'Zero-Trust Role-Based Access Control enforcement active across all API & Socket routes.',
        actor: 'system@quizbee.com',
        actorRole: 'system',
        status: 'success',
        ip: '127.0.0.1',
        timestamp: new Date().toISOString(),
      },
    ],
    'id'
  );
  await runMigrateV2();
}

export async function bootstrapProductionAdmin() {
  const email = String(process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.BOOTSTRAP_ADMIN_PASSWORD || '');
  if (!email || password.length < 8) return null;

  const existingAdminCount = await User.countDocuments({ role: 'admin' });
  if (existingAdminCount > 0) return null;

  const existingEmail = await User.findOne({ email }).lean();
  if (existingEmail) return null;

  const created = await User.create({
    id: `usr_admin_boot_${Date.now()}`,
    loginId: String(process.env.BOOTSTRAP_ADMIN_LOGIN_ID || 'admin').trim().toLowerCase(),
    name: String(process.env.BOOTSTRAP_ADMIN_NAME || 'Organization Admin').trim(),
    email,
    password,
    role: 'admin',
    organizationId: 'org_acme',
    organizationName: String(process.env.BOOTSTRAP_ADMIN_ORG || 'Acme Technologies Inc.').trim(),
    department: 'Administration',
    jobTitle: 'Organization Administrator',
    status: 'Active',
  });
  console.log(`\x1b[32m✔ Bootstrapped initial admin user: ${created.email}\x1b[0m`);
  return created.toObject();
}

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return true;
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/quizbee';

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    console.log(`\x1b[32m✔ MongoDB Connected Successfully: ${conn.connection.host}\x1b[0m`);
    if (shouldAutoSeed()) {
      await seedDatabaseIdempotent();
    }
    await bootstrapProductionAdmin();
    return true;
  } catch (error) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`FATAL: Failed to connect to MongoDB at ${mongoUri}: ${error.message}`);
    }

    console.log(`\x1b[33mℹ Local MongoDB unavailable (${mongoUri}). Booting mongodb-memory-server for dev persistence...\x1b[0m`);
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const safeDir = resolveSafeMongoTmpDir('dev');
    memoryDbPath = safeDir;
    const createOpts = safeDir ? { instance: { dbPath: safeDir } } : undefined;
    memoryServer = await MongoMemoryServer.create(createOpts);
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    isConnected = true;
    console.log(`\x1b[32m✔ In-Memory MongoDB Instance Started: ${memUri}\x1b[0m`);
    if (shouldAutoSeed()) {
      await seedDatabaseIdempotent();
    }
    await bootstrapProductionAdmin();
    return true;
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  isConnected = false;
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  if (memoryDbPath) {
    try {
      fs.rmSync(memoryDbPath, { recursive: true, force: true });
    } catch {}
    memoryDbPath = null;
  }
};

export const getDbStatus = () => isConnected || mongoose.connection.readyState === 1;
