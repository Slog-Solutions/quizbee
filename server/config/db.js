import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

let isConnected = false;

export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/quizbee';
  
  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000, // Quick timeout fallback if MongoDB service is not started
    });
    isConnected = true;
    console.log(`\x1b[32m✔ MongoDB Connected Successfully: ${conn.connection.host}\x1b[0m`);
    return true;
  } catch (error) {
    isConnected = false;
    console.log(`\x1b[33mℹ MongoDB not detected at ${mongoUri}. Operating with high-performance persistent in-memory fallback store.\x1b[0m`);
    console.log(`\x1b[36mℹ To connect MongoDB: Install MongoDB or set MONGO_URI in .env (e.g. MongoDB Atlas cluster uri).\x1b[0m`);
    return false;
  }
};

export const getDbStatus = () => isConnected;

