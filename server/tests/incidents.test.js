import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { auth, createIncident, createService, registerUser } from './helpers.js';

const validIncident = (serviceId) => ({
  title: 'Database connection timeout',
  description: 'Application cannot connect to the primary database.',
  service: serviceId,
  severity: 'Critical',
});

const NON_EXISTENT_ID = '64b7f0f2f2f2f2f2f2f2f2f2';

describe('Incident creation', () => {
  it('creates an Open incident with a reference and an initial history entry', async () => {
    const { token, user } = await registerUser();
    const service = await createService(token);
    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send({
        ...validIncident(service._id),
        // protected fields must be ignored
        status: 'Resolved',
        reportedBy: NON_EXISTENT_ID,
        incidentRef: 'HACKED',
        resolvedAt: new Date().toISOString(),
      });

    expect(res.status).toBe(201);
    const incident = res.body.data.incident;
    expect(incident.incidentRef).toMatch(/^INC-[A-F0-9]{6}$/);
    expect(incident.status).toBe('Open');
    expect(incident.resolvedAt).toBeNull();
    expect(incident.reportedBy._id).toBe(user._id);
    expect(incident.activityHistory).toHaveLength(1);
    expect(incident.activityHistory[0]).toMatchObject({ action: 'Incident reported', newStatus: 'Open' });
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/incidents').send({});
    expect(res.status).toBe(401);
  });

  it('rejects missing required fields', async () => {
    const { token } = await registerUser();
    const res = await request(app).post('/api/incidents').set(auth(token)).send({ severity: 'High' });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['title', 'description', 'service']));
  });

  it('rejects an invalid severity', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const res = await request(app)
      .post('/api/incidents')
      .set(auth(token))
      .send({ ...validIncident(service._id), severity: 'Urgent' });

    expect(res.status).toBe(400);
  });

  it('rejects a service that does not exist', async () => {
    const { token } = await registerUser();
    const res = await request(app).post('/api/incidents').set(auth(token)).send(validIncident(NON_EXISTENT_ID));
    expect(res.status).toBe(400);
  });

  it('rejects another user\'s service', async () => {
    const owner = await registerUser();
    const attacker = await registerUser();
    const service = await createService(owner.token);
    const res = await request(app).post('/api/incidents').set(auth(attacker.token)).send(validIncident(service._id));

    expect(res.status).toBe(400);
  });

  it('rejects a malformed service id', async () => {
    const { token } = await registerUser();
    const res = await request(app).post('/api/incidents').set(auth(token)).send(validIncident('abc'));
    expect(res.status).toBe(400);
  });
});

describe('Incident details and ownership', () => {
  it('returns incident details with service and reporter names', async () => {
    const { token } = await registerUser();
    const service = await createService(token, { name: 'Payment API' });
    const incident = await createIncident(token, service._id);
    const res = await request(app).get(`/api/incidents/${incident._id}`).set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.incident.service.name).toBe('Payment API');
    expect(res.body.data.incident.reportedBy.name).toEqual(expect.any(String));
    expect(res.body.data.incident.activityHistory[0].performedBy.name).toEqual(expect.any(String));
  });

  it('returns 400 for an invalid id and 404 for an unknown id', async () => {
    const { token } = await registerUser();

    const invalid = await request(app).get('/api/incidents/not-an-id').set(auth(token));
    expect(invalid.status).toBe(400);

    const missing = await request(app).get(`/api/incidents/${NON_EXISTENT_ID}`).set(auth(token));
    expect(missing.status).toBe(404);
  });

  it('hides incidents from other users', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const service = await createService(owner.token);
    const incident = await createIncident(owner.token, service._id);

    const get = await request(app).get(`/api/incidents/${incident._id}`).set(auth(other.token));
    const patch = await request(app).patch(`/api/incidents/${incident._id}`).set(auth(other.token)).send({ title: 'Hacked title' });
    const del = await request(app).delete(`/api/incidents/${incident._id}`).set(auth(other.token));

    expect([get.status, patch.status, del.status]).toEqual([404, 404, 404]);
  });

  it('rejects unauthenticated access', async () => {
    const res = await request(app).get(`/api/incidents/${NON_EXISTENT_ID}`);
    expect(res.status).toBe(401);
  });
});

describe('Incident update and deletion', () => {
  it('updates allowed fields', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const incident = await createIncident(token, service._id);
    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set(auth(token))
      .send({ title: 'Updated title', severity: 'Low', rootCause: 'Misconfigured timeout' });

    expect(res.status).toBe(200);
    expect(res.body.data.incident).toMatchObject({ title: 'Updated title', severity: 'Low', rootCause: 'Misconfigured timeout' });
  });

  it('keeps severity sorting correct after editing an incident severity', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const edited = await createIncident(token, service._id, { severity: 'Critical' });
    const other = await createIncident(token, service._id, { severity: 'Medium' });

    const update = await request(app)
      .patch(`/api/incidents/${edited._id}`)
      .set(auth(token))
      .send({ severity: 'Low' });
    expect(update.status).toBe(200);

    const sorted = await request(app)
      .get('/api/incidents?sortBy=severity&order=desc')
      .set(auth(token));

    expect(sorted.body.data.incidents.map((incident) => incident._id)).toEqual([other._id, edited._id]);
  });

  it('rejects protected fields on the general update endpoint', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const incident = await createIncident(token, service._id);

    for (const body of [{ status: 'Resolved' }, { reportedBy: NON_EXISTENT_ID }, { incidentRef: 'X' }, { resolvedAt: new Date() }, { activityHistory: [] }]) {
      const res = await request(app).patch(`/api/incidents/${incident._id}`).set(auth(token)).send(body);
      expect(res.status).toBe(400);
    }
  });

  it('rejects moving an incident to another user\'s service', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const incident = await createIncident(owner.token, (await createService(owner.token))._id);
    const foreignService = await createService(other.token);
    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set(auth(owner.token))
      .send({ service: foreignService._id });

    expect(res.status).toBe(400);
  });

  it('deletes an incident', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const incident = await createIncident(token, service._id);

    const del = await request(app).delete(`/api/incidents/${incident._id}`).set(auth(token));
    expect(del.status).toBe(200);

    const after = await request(app).get(`/api/incidents/${incident._id}`).set(auth(token));
    expect(after.status).toBe(404);
  });
});

describe('Incident list: search, filter, sort, pagination', () => {
  it('returns only the current user\'s incidents', async () => {
    const userA = await registerUser();
    const userB = await registerUser();
    await createIncident(userA.token, (await createService(userA.token))._id);
    await createIncident(userB.token, (await createService(userB.token))._id);

    const res = await request(app).get('/api/incidents').set(auth(userA.token));
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.pagination.totalItems).toBe(1);
  });

  it('searches by title, description and incident reference', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const target = await createIncident(token, service._id, { title: 'Kafka consumer lag', description: 'Messages are delayed.' });
    await createIncident(token, service._id, { title: 'Disk almost full', description: 'Logs filling the volume.' });

    const byTitle = await request(app).get('/api/incidents?search=kafka').set(auth(token));
    expect(byTitle.body.data.incidents.map((i) => i._id)).toEqual([target._id]);

    const byDescription = await request(app).get('/api/incidents?search=volume').set(auth(token));
    expect(byDescription.body.data.incidents).toHaveLength(1);

    const byRef = await request(app).get(`/api/incidents?search=${target.incidentRef}`).set(auth(token));
    expect(byRef.body.data.incidents.map((i) => i._id)).toEqual([target._id]);
  });

  it('treats regex characters in search as plain text', async () => {
    const { token } = await registerUser();
    await createIncident(token, (await createService(token))._id);
    const res = await request(app).get('/api/incidents').query({ search: '(.*' }).set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(0);
  });

  it('filters by severity, status and service', async () => {
    const { token } = await registerUser();
    const serviceA = await createService(token);
    const serviceB = await createService(token);
    await createIncident(token, serviceA._id, { severity: 'Critical' });
    const low = await createIncident(token, serviceB._id, { severity: 'Low' });
    await request(app).patch(`/api/incidents/${low._id}/status`).set(auth(token)).send({ status: 'Investigating' });

    const bySeverity = await request(app).get('/api/incidents?severity=Critical').set(auth(token));
    expect(bySeverity.body.data.incidents).toHaveLength(1);

    const byStatus = await request(app).get('/api/incidents?status=Investigating').set(auth(token));
    expect(byStatus.body.data.incidents.map((i) => i._id)).toEqual([low._id]);

    const byService = await request(app).get(`/api/incidents?service=${serviceB._id}`).set(auth(token));
    expect(byService.body.data.incidents).toHaveLength(1);
  });

  it('sorts by real severity priority, not alphabetically', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    for (const severity of ['Low', 'Critical', 'Medium', 'High']) {
      await createIncident(token, service._id, { severity });
    }

    const desc = await request(app).get('/api/incidents?sortBy=severity&order=desc').set(auth(token));
    expect(desc.body.data.incidents.map((i) => i.severity)).toEqual(['Critical', 'High', 'Medium', 'Low']);

    const asc = await request(app).get('/api/incidents?sortBy=severity&order=asc').set(auth(token));
    expect(asc.body.data.incidents.map((i) => i.severity)).toEqual(['Low', 'Medium', 'High', 'Critical']);
  });

  it('sorts by creation date, newest first by default', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const first = await createIncident(token, service._id, { title: 'First incident' });
    const second = await createIncident(token, service._id, { title: 'Second incident' });

    const res = await request(app).get('/api/incidents').set(auth(token));
    expect(res.body.data.incidents.map((i) => i._id)).toEqual([second._id, first._id]);
  });

  it('paginates results with metadata', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    for (let i = 1; i <= 5; i += 1) {
      await createIncident(token, service._id, { title: `Incident number ${i}` });
    }

    const res = await request(app).get('/api/incidents?page=3&limit=2').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.pagination).toEqual({
      page: 3, limit: 2, totalItems: 5, totalPages: 3, hasNextPage: false, hasPrevPage: true,
    });
  });

  it('rejects invalid query parameters', async () => {
    const { token } = await registerUser();
    for (const query of ['limit=1000', 'page=0', 'severity=Urgent', 'sortBy=title', 'service=abc']) {
      const res = await request(app).get(`/api/incidents?${query}`).set(auth(token));
      expect(res.status).toBe(400);
    }
  });
});