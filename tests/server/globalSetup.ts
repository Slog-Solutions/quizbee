import fs from 'fs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { resolveSafeMongoTmpDir } from '../../server/config/db.js';

export async function setup() {
  const safeDir = resolveSafeMongoTmpDir('vitest');
  const opts = safeDir ? { instance: { dbPath: safeDir } } : undefined;
  const mongod = await MongoMemoryServer.create(opts);
  process.env.TEST_MONGO_URI = mongod.getUri();

  return async () => {
    delete process.env.TEST_MONGO_URI;
    await mongod.stop();
    if (safeDir) {
      try {
        fs.rmSync(safeDir, { recursive: true, force: true });
      } catch {}
    }
  };
}
