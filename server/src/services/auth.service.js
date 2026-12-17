import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwtExpiresIn,
  });
}

export async function registerUser({ name, email, password }) {
  if (await User.exists({ email })) {
    throw new AppError('Email is already registered', 409);
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  // The unique index on email still protects us if two requests race.
  const user = await User.create({ name, email, password: passwordHash });
  return { user, token: signToken(user) };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = user && (await bcrypt.compare(password, user.password));

  // Same message for "unknown email" and "wrong password" so attackers can't enumerate users.
  if (!passwordMatches) throw new AppError('Invalid email or password', 401);

  return { user, token: signToken(user) };
}