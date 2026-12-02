import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Organization } from '../models/Organization.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { Course } from '../models/Course.js';
import { Group } from '../models/Group.js';
import { Session } from '../models/Session.js';
import { Report } from '../models/Report.js';
import { Assignment } from '../models/Assignment.js';

dotenv.config();

/**
 * Idempotent v2 tenancy migration:
 * Ensures org_acme exists as a business Organization and backfills orgId on legacy corporate docs.
 */
export async function runMigrateV2() {
  await Organization.updateOne(
    { id: 'org_acme' },
    {
      $setOnInsert: {
        id: 'org_acme',
        name: 'Acme Technologies Inc.',
        type: 'business',
        plan: 'enterprise',
        domain: 'acmecloud.internal',
        settings: { allowPublicJoining: true },
      },
    },
    { upsert: true }
  );

  await Promise.all([
    User.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }, { orgId: '' }] },
      [{ $set: { orgId: { $ifNull: ['$organizationId', 'org_acme'] } } }],
      { updatePipeline: true }
    ),
    Resource.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      [{ $set: { orgId: { $ifNull: ['$organizationId', 'org_acme'] } } }],
      { updatePipeline: true }
    ),
    Course.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      [{ $set: { orgId: { $ifNull: ['$organizationId', 'org_acme'] } } }],
      { updatePipeline: true }
    ),
    Group.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      { $set: { orgId: 'org_acme' } }
    ),
    Session.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      { $set: { orgId: 'org_acme' } }
    ),
    Report.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      { $set: { orgId: 'org_acme' } }
    ),
    Assignment.updateMany(
      { $or: [{ orgId: { $exists: false } }, { orgId: null }] },
      { $set: { orgId: 'org_acme' } }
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
