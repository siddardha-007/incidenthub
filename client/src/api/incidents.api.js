import api from './axios';

// The backend rejects empty-string filters (e.g. severity=), so drop empty values first.
const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));

// Returns { incidents, pagination } where pagination =
// { page, limit, totalItems, totalPages, hasNextPage, hasPrevPage }
export async function listIncidents(params) {
  const res = await api.get('/incidents', { params: cleanParams(params) });
  return { incidents: res.data.data.incidents, pagination: res.data.pagination };
}

export async function getIncident(id) {
  const res = await api.get(`/incidents/${id}`);
  return res.data.data.incident;
}

// body: { title, description, service, severity }
export async function createIncident(payload) {
  const res = await api.post('/incidents', payload);
  return res.data.data.incident;
}

// body: any of { title, description, service, severity, rootCause, resolutionNotes }
export async function updateIncident(id, payload) {
  const res = await api.patch(`/incidents/${id}`, payload);
  return res.data.data.incident;
}

// body: { status, note?, resolutionNotes?, rootCause? }
export async function changeIncidentStatus(id, payload) {
  const res = await api.patch(`/incidents/${id}/status`, payload);
  return res.data.data.incident;
}

export async function deleteIncident(id) {
  await api.delete(`/incidents/${id}`);
}