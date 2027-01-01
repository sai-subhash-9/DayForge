import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async () => {
  mongoose.set('strictQuery', true);
  try {
    const conn = await mongoose.connect(env.mongodbUri, {
      autoIndex: !env.isProd,
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`[DAYFORGE DB] Connected to MongoDB: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error('[DAYFORGE DB] Connection error:', err.message);
    throw err;
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
};
