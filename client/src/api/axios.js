import axios from 'axios';
import { TOKEN_KEY } from '../utils/constants';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

// AuthContext registers a callback here so this file doesn't depend on React.
let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');
    const hadToken = Boolean(localStorage.getItem(TOKEN_KEY));

    // 401 on a protected call with a stored token means the session is invalid or expired.
    // A wrong password on /auth/login is NOT a session problem, so it's excluded.
    // Removing the token first prevents repeated handling / redirect loops.
    if (error.response?.status === 401 && hadToken && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_KEY);
      if (onUnauthorized) onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export default api;