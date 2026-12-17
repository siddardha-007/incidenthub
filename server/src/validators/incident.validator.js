import { z } from 'zod';
import { SEVERITIES, STATUSES } from '../constants/index.js';
import { objectIdSchema, hasAtLeastOneField, AT_LEAST_ONE_FIELD_MESSAGE } from './common.validator.js';

const title = z.string().trim().min(3, 'Title must be at least 3 characters').max(150);
const description = z.string().trim().min(1, 'Description is required').max(5000);
const longText = z.string().trim().max(2000);

// Extra keys (reportedBy, status, ...) are stripped on create.
export const createIncidentSchema = z.object({
  title,
  description,
  service: objectIdSchema,
  severity: z.enum(SEVERITIES),
});

// Strict: status, reportedBy, incidentRef, resolvedAt, activityHistory are rejected with 400.
export const updateIncidentSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    service: objectIdSchema.optional(),
    severity: z.enum(SEVERITIES).optional(),
    rootCause: longText.optional(),
    resolutionNotes: longText.optional(),
  })
  .strict()
  .refine(hasAtLeastOneField, AT_LEAST_ONE_FIELD_MESSAGE);

export const changeStatusSchema = z.object({
  status: z.enum(STATUSES),
  note: z.string().trim().max(1000).optional(),
  resolutionNotes: longText.optional(),
  rootCause: longText.optional(),
});

// Query-string values arrive as strings, so numbers use z.coerce.
export const listIncidentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  severity: z.enum(SEVERITIES).optional(),
  status: z.enum(STATUSES).optional(),
  service: objectIdSchema.optional(),
  sortBy: z.enum(['createdAt', 'severity']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});