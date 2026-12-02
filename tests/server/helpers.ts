import fs from 'fs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../server/app.js';
import { seedDatabaseIdempotent, resolveSafeMongoTmpDir } from '../../server/config/db.js';

let mongod: MongoMemoryServer | null = null;
let mongoDbPath: string | null = null;

export async function startTestDb() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'quizbee_test_secret_key';

  if (mongoose.connection.readyState === 0) {
    if (process.env.TEST_MONGO_URI) {
      await mongoose.connect(process.env.TEST_MONGO_URI);
    } else {
      const safeDir = resolveSafeMongoTmpDir('test');
      mongoDbPath = safeDir;
      const opts = safeDir ? { instance: { dbPath: safeDir } } : undefined;
      mongod = await MongoMemoryServer.create(opts);
      await mongoose.connect(mongod.getUri());
    }
  }
  await resetTestDb();
}

export async function resetTestDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
  await seedDatabaseIdempotent();
}

export async function stopTestDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongod) {
    await mongod.stop();
    mongod = null;
  }
  if (mongoDbPath) {
    try {
      fs.rmSync(mongoDbPath, { recursive: true, force: true });
    } catch {}
    mongoDbPath = null;
  }
}

export function buildTestApp(): Express {
  return createApp();
}

export async function loginAgent(app: Express, identifier: string, password: string) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email: identifier, password });
  return { agent, res, token: res.body?.token as string };
}

export function containsKeyDeep(obj: unknown, forbiddenKeys: string[]): string | null {
  if (!obj || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const hit = containsKeyDeep(item, forbiddenKeys);
      if (hit) return hit;
    }
    return null;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (forbiddenKeys.includes(k) && v !== undefined) return k;
    const hit = containsKeyDeep(v, forbiddenKeys);
    if (hit) return hit;
  }
  return null;
}
