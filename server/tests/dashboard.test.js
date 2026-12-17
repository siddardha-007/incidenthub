import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { auth, changeStatus, createIncident, createService, registerUser } from './helpers.js';

const getStats = async (token) => (await request(app).get('/api/dashboard/stats').set(auth(token))).body.data.stats;

describe('GET /api/dashboard/stats', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.status).toBe(401);
  });

  it('returns predictable empty statistics for a new user', async () => {
    const { token } = await registerUser();
    const stats = await getStats(token);

    expect(stats.summary).toEqual({
      totalIncidents: 0,
      activeIncidents: 0,
      criticalActiveIncidents: 0,
      resolvedIncidents: 0,
      totalServices: 0,
      averageResolutionTimeHours: null,
    });
    expect(stats.incidentsBySeverity).toHaveLength(4);
    expect(stats.incidentsBySeverity.every((row) => row.count === 0)).toBe(true);
    expect(stats.incidentsByStatus).toHaveLength(4);
    expect(stats.incidentTrend).toHaveLength(7);
    expect(stats.incidentTrend.every((day) => day.count === 0)).toBe(true);
    expect(stats.recentIncidents).toEqual([]);
    expect(stats.criticalIncidents).toEqual([]);
    expect(stats.serviceIncidentCounts).toEqual([]);
  });

  it('calculates correct counts from real data', async () => {
    const { token } = await registerUser();
    const serviceA = await createService(token, { name: 'Payment API' });
    const serviceB = await createService(token, { name: 'Auth Service' });

    await createIncident(token, serviceA._id, { severity: 'Critical' });
    const high = await createIncident(token, serviceA._id, { severity: 'High' });
    const low = await createIncident(token, serviceB._id, { severity: 'Low' });
    await createIncident(token, serviceB._id, { severity: 'Medium' });

    await changeStatus(token, high._id, { status: 'Investigating' });
    await changeStatus(token, low._id, { status: 'Investigating' });
    await changeStatus(token, low._id, { status: 'Resolved', resolutionNotes: 'Fixed' });

    const stats = await getStats(token);

    expect(stats.summary).toMatchObject({
      totalIncidents: 4,
      activeIncidents: 3,
      criticalActiveIncidents: 1,
      resolvedIncidents: 1,
      totalServices: 2,
    });
    expect(stats.summary.averageResolutionTimeHours).toEqual(expect.any(Number));
    expect(stats.summary.averageResolutionTimeHours).toBeGreaterThanOrEqual(0);

    const severityCount = (name) => stats.incidentsBySeverity.find((row) => row.severity === name).count;
    expect([severityCount('Critical'), severityCount('High'), severityCount('Medium'), severityCount('Low')]).toEqual([1, 1, 1, 1]);

    const statusCount = (name) => stats.incidentsByStatus.find((row) => row.status === name).count;
    expect([statusCount('Open'), statusCount('Investigating'), statusCount('Monitoring'), statusCount('Resolved')]).toEqual([2, 1, 0, 1]);

    expect(stats.incidentTrend.at(-1).count).toBe(4); // all created today
    expect(stats.recentIncidents).toHaveLength(4);
    expect(stats.criticalIncidents).toHaveLength(1);

    const paymentApi = stats.serviceIncidentCounts.find((row) => row.name === 'Payment API');
    const authService = stats.serviceIncidentCounts.find((row) => row.name === 'Auth Service');
    expect(paymentApi).toMatchObject({ totalIncidents: 2, activeIncidents: 2 });
    expect(authService).toMatchObject({ totalIncidents: 2, activeIncidents: 1 });
  });

  it('only counts the current user\'s data', async () => {
    const userA = await registerUser();
    const userB = await registerUser();
    await createIncident(userA.token, (await createService(userA.token))._id);
    const serviceB = await createService(userB.token);
    await createIncident(userB.token, serviceB._id, { severity: 'Critical' });
    await createIncident(userB.token, serviceB._id, { severity: 'Critical' });

    const statsA = await getStats(userA.token);
    const statsB = await getStats(userB.token);

    expect(statsA.summary.totalIncidents).toBe(1);
    expect(statsA.summary.criticalActiveIncidents).toBe(0);
    expect(statsB.summary.totalIncidents).toBe(2);
    expect(statsB.summary.criticalActiveIncidents).toBe(2);
    expect(statsB.summary.totalServices).toBe(1);
  });
});