import api from './axios';

// Backend: { success, message, data: { user, token } }
export async function registerUser(payload) {
  const res = await api.post('/auth/register', payload);
  return res.data.data;
}

export async function loginUser(payload) {
  const res = await api.post('/auth/login', payload);
  return res.data.data;
}

// Backend: data: { user }
export async function getCurrentUser() {
  const res = await api.get('/auth/me');
  return res.data.data.user;
}