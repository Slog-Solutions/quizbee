import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');

const AI_ENV_KEYS = new Set([
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'OPENAI_API_KEY',
  'OPENAI_MODEL',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
]);
const envFileAiKeys = new Set();

const applyEnvFile = (filePath) => {
  if (!fs.existsSync(filePath)) return;
  const parsed = dotenv.parse(fs.readFileSync(filePath, 'utf8'));
  for (const [key, val] of Object.entries(parsed)) {
    const current = process.env[key];
    if (current === undefined || (!String(current).trim() && String(val).trim())) {
      process.env[key] = val;
      if (AI_ENV_KEYS.has(key)) envFileAiKeys.add(key);
    }
  }
};

/**
 * Re-reads AI keys from server/.env and .env so editing keys during dev takes effect without restarting.
 */
export function refreshAiEnvFromFiles() {
  if (process.env.NODE_ENV === 'test') return;
  const merged = {};
  for (const p of [rootEnvPath, serverEnvPath]) {
    if (!fs.existsSync(p)) continue;
    const parsed = dotenv.parse(fs.readFileSync(p, 'utf8'));
    for (const key of AI_ENV_KEYS) {
      if (typeof parsed[key] === 'string' && parsed[key].trim()) {
        merged[key] = parsed[key].trim();
      }
    }
  }
  for (const [key, val] of Object.entries(merged)) {
    if (process.env[key] === undefined || !String(process.env[key]).trim() || envFileAiKeys.has(key)) {
      process.env[key] = val;
      envFileAiKeys.add(key);
    }
  }
}

/**
 * Loads server/.env before root .env so server-specific configuration (such as MONGO_URI)
 * takes precedence over root .env without overriding explicit host environment variables
 * or letting empty placeholder keys block populated values.
 */
export function loadServerEnv() {
  if (process.env.NODE_ENV === 'test') return;
  applyEnvFile(serverEnvPath);
  applyEnvFile(rootEnvPath);
}

loadServerEnv();
