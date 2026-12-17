import { z } from 'zod';
import { ENVIRONMENTS } from '../constants/index.js';
import { hasAtLeastOneField, AT_LEAST_ONE_FIELD_MESSAGE } from './common.validator.js';

const name = z.string().trim().min(2, 'Service name must be at least 2 characters').max(80);
const description = z.string().trim().max(500);
const environment = z.enum(ENVIRONMENTS);

export const createServiceSchema = z.object({
  name,
  description: description.optional(),
  environment,
});

// .strict() rejects unknown keys such as "owner" instead of silently ignoring them.
export const updateServiceSchema = z
  .object({
    name: name.optional(),
    description: description.optional(),
    environment: environment.optional(),
  })
  .strict()
  .refine(hasAtLeastOneField, AT_LEAST_ONE_FIELD_MESSAGE);