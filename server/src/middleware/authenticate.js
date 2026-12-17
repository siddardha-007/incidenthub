import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';

// Identity always comes from the verified token, never from the request body.
export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401);
  }

  const token = header.slice('Bearer '.length);
  // Throws JsonWebTokenError / TokenExpiredError, mapped to 401 by the error handler.
  const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });

  const user = await User.findById(payload.sub);
  if (!user) throw new AppError('User no longer exists', 401);

  req.user = user;
  next();
}