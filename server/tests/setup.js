import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { config } from '../src/config/env.js';
import { isSafeTestDatabase } from './testDatabaseName.js';

beforeAll(async () => {
  await connectDB();

  const dbName = mongoose.connection.name;
  if (!isSafeTestDatabase(dbName, config.mongoUri, process.env.MONGODB_URI)) {
    await disconnectDB();
    throw new Error(`Refusing to run tests on database "${dbName}". Expected the isolated incidenthub_test database and a separate test URI.`);
  }
});

// Every test starts with empty collections, so tests never depend on each other.
beforeEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await disconnectDB();
});