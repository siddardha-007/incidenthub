import crypto from 'crypto';
import mongoose from 'mongoose';

export const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));

// Escape regex special characters so user search text is treated as plain text.
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Copy only explicitly allowed keys (an allow-list) from an object.
export function pick(source, allowedKeys) {
  const result = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
}

// Example: INC-A1B2C3 (16.7M combinations; the unique index + retry handles collisions)
export const generateIncidentRef = () => `INC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

export function buildPagination(page, limit, totalItems) {
  const totalPages = Math.ceil(totalItems / limit);
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}