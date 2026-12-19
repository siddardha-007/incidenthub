import api from './axios';

// stats = { summary, incidentsBySeverity, incidentsByStatus, incidentTrend,
//           recentIncidents, criticalIncidents, serviceIncidentCounts }
export async function getDashboardStats() {
  const res = await api.get('/dashboard/stats');
  return res.data.data.stats;
}