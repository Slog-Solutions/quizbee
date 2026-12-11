import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');

/**
 * Loads server/.env before root .env so server-specific configuration (such as MONGO_URI)
 * takes precedence over root .env without overriding explicit host environment variables.
 */
export function loadServerEnv() {
  if (process.env.NODE_ENV === 'test') return;
  if (fs.existsSync(serverEnvPath)) {
    dotenv.config({ path: serverEnvPath });
  }
  if (fs.existsSync(rootEnvPath)) {
    dotenv.config({ path: rootEnvPath });
  }
}

loadServerEnv();
