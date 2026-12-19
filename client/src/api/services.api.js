import api from './axios';

// Each service includes incidentCount and activeIncidentCount.
export async function listServices() {
  const res = await api.get('/services');
  return res.data.data.services;
}

export async function createService(payload) {
  const res = await api.post('/services', payload);
  return res.data.data.service;
}

export async function updateService(id, payload) {
  const res = await api.patch(`/services/${id}`, payload);
  return res.data.data.service;
}

export async function deleteService(id) {
  await api.delete(`/services/${id}`);
}