import '../config/env.js';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { Organization } from '../models/Organization.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { Course } from '../models/Course.js';
import { Session } from '../models/Session.js';
import { Report } from '../models/Report.js';
import { Assignment } from '../models/Assignment.js';

/**
 * Idempotent migration ensuring org_campus exists and backfilling orgId on campus docs.
 */
export async function runMigrateV2() {
  await Organization.updateOne(
    { id: 'org_campus' },
    {
      $setOnInsert: {
        id: 'org_campus',
        name: 'Oakridge College & High School',
        type: 'college',
        domain: 'oakridge.edu',
        settings: {
          academicTerm: '2026-2027',
          brandColor: '#FF319F',
          allowSelfRegistration: true,
          requireTeacherApproval: true,
        },
      },
    },
    { upsert: true }
  );

  await Promise.all([
    User.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }, { orgId: '' }] },
      [{ $set: { orgId: { $ifNull: ['$organizationId', 'org_campus'] } } }],
      { updatePipeline: true }
    ),
    Resource.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      [{ $set: { orgId: { $ifNull: ['$organizationId', 'org_campus'] } } }],
      { updatePipeline: true }
    ),
    Course.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      [{ $set: { orgId: { $ifNull: ['$organizationId', 'org_campus'] } } }],
      { updatePipeline: true }
    ),
    Session.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      { $set: { orgId: 'org_campus' } }
    ),
    Report.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      { $set: { orgId: 'org_campus' } }
    ),
    Assignment.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      { $set: { orgId: 'org_campus' } }
    ),
  ]);
}

const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/quizbee';
  mongoose
    .connect(uri)
    .then(async () => {
      await runMigrateV2();
      console.log('✔ migrate-v2 backfill completed successfully');
      await mongoose.disconnect();
    })
    .catch((err) => {
      console.error('✖ migrate-v2 failed:', err);
      process.exit(1);
    });
}
