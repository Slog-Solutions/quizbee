import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { Course } from '../models/Course.js';
import { Group } from '../models/Group.js';
import { Session } from '../models/Session.js';
import { Report } from '../models/Report.js';
import {
  SEED_USERS,
  SEED_RESOURCES,
  SEED_COURSES,
  SEED_GROUPS,
  SEED_SESSIONS,
  SEED_REPORTS,
} from '../data/seedData.js';

dotenv.config();

let isConnected = false;

const seedDatabaseIfEmpty = async () => {
  try {
    if ((await User.countDocuments()) === 0) {
      await User.insertMany(SEED_USERS.map((u) => ({ ...u, password: u.passwordHash })));
    }
    if ((await Resource.countDocuments()) === 0) {
      await Resource.insertMany(SEED_RESOURCES);
    }
    if ((await Course.countDocuments()) === 0) {
      await Course.insertMany(SEED_COURSES);
    }
    if ((await Group.countDocuments()) === 0) {
      await Group.insertMany(SEED_GROUPS);
    }
    if ((await Session.countDocuments()) === 0) {
      await Session.insertMany(Object.values(SEED_SESSIONS));
    }
    if ((await Report.countDocuments()) === 0) {
      await Report.insertMany(SEED_REPORTS);
    }
  } catch (err) {
    console.warn('MongoDB auto-seed skipped:', err.message);
  }
};

export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/quizbee';

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000, // Quick timeout fallback if MongoDB service is not started
    });
    isConnected = true;
    console.log(`\x1b[32m✔ MongoDB Connected Successfully: ${conn.connection.host}\x1b[0m`);
    await seedDatabaseIfEmpty();
    return true;
  } catch (error) {
    isConnected = false;
    console.log(`\x1b[33mℹ MongoDB not detected at ${mongoUri}. Operating with high-performance persistent in-memory fallback store.\x1b[0m`);
    console.log(`\x1b[36mℹ To connect MongoDB: Install MongoDB or set MONGO_URI in .env (e.g. MongoDB Atlas cluster uri).\x1b[0m`);
    return false;
  }
};

export const getDbStatus = () => isConnected;
