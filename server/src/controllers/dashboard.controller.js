import { getDashboardStats } from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getStats(req, res) {
  const stats = await getDashboardStats(req.user._id);
  sendSuccess(res, { message: 'Dashboard statistics retrieved', data: { stats } });
}