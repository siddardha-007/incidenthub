import { rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// Slows down brute-force attempts on login/register: 20 requests per IP per 15 minutes.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest, // keeps automated tests from tripping the limiter
  handler: (req, res, next) => next(new AppError('Too many attempts. Please try again in 15 minutes.', 429)),
});