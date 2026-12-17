import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { connectDB, disconnectDB } from '../src/config/db.js';

beforeAll(async () => {
  await connectDB();

  // Safeguard: cleanup below deletes data, so only ever run on a database named "*test*".
  const dbName = mongoose.connection.name;
  if (!dbName.toLowerCase().includes('test')) {
    await disconnectDB();
    throw new Error(`Refusing to run tests on database "${dbName}". Its name must contain "test".`);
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