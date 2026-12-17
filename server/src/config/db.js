import mongoose from 'mongoose';
import dns from 'node:dns';
import { config } from './env.js';

// Use Google DNS to resolve MongoDB Atlas SRV records
dns.setServers(['8.8.8.8', '8.8.4.4']);

export async function connectDB() {
  mongoose.set('strictQuery', true);

  await mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
}