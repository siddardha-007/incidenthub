import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function register(req, res) {
  const { user, token } = await authService.registerUser(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Registration successful', data: { user, token } });
}

export async function login(req, res) {
  const { user, token } = await authService.loginUser(req.body);
  sendSuccess(res, { message: 'Login successful', data: { user, token } });
}

export async function getCurrentUser(req, res) {
  sendSuccess(res, { message: 'Current user retrieved', data: { user: req.user } });
}