import { z } from 'zod';

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const idParamSchema = z.object({ id: objectIdSchema });

export const hasAtLeastOneField = (obj) => Object.keys(obj).length > 0;
export const AT_LEAST_ONE_FIELD_MESSAGE = 'At least one field must be provided';