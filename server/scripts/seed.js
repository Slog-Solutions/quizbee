import '../config/env.js';
import mongoose from 'mongoose';
import { seedDatabaseIdempotent, bootstrapProductionAdmin } from '../config/db.js';
import { Organization } from '../models/Organization.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { Course } from '../models/Course.js';
import { Group } from '../models/Group.js';
import { Class } from '../models/Class.js';
import { Standard } from '../models/Standard.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { AccommodationProfile } from '../models/AccommodationProfile.js';
import { Session } from '../models/Session.js';
import { Report } from '../models/Report.js';
import { Assignment } from '../models/Assignment.js';
import { AuditEvent } from '../models/AuditEvent.js';

/**
 * Seeds the MongoDB instance configured by server/.env (or process.env.MONGO_URI)
 * with all initial organizations, demo credentials, quizzes, courses, classes,
 * groups, standards, sessions, reports, and assignments.
 */
async function runSeed() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not configured in server/.env, .env, or process.env');
  }

  const maskedUri = uri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:***@');
  console.log(`Connecting to MongoDB: ${maskedUri}`);

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  await seedDatabaseIdempotent();
  await bootstrapProductionAdmin();

  const summaryModels = [
    ['organizations', Organization],
    ['users', User],
    ['resources', Resource],
    ['courses', Course],
    ['groups', Group],
    ['classes', Class],
    ['standards', Standard],
    ['studentprofiles', StudentProfile],
    ['accommodationprofiles', AccommodationProfile],
    ['sessions', Session],
    ['reports', Report],
    ['assignments', Assignment],
    ['auditevents', AuditEvent],
  ];

  console.log('Seed completed. Collection counts:');
  for (const [label, Model] of summaryModels) {
    const count = await Model.countDocuments();
    console.log(`  - ${label}: ${count}`);
  }

  await mongoose.disconnect();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
