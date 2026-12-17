import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { auth, createIncident, createService, registerUser } from './helpers.js';

const validService = { name: 'Payment API', description: 'Handles payments', environment: 'Production' };

describe('Service creation', () => {
  it('creates a service owned by the authenticated user (ignores injected owner)', async () => {
    const { token, user } = await registerUser();
    const res = await request(app)
      .post('/api/services')
      .set(auth(token))
      .send({ ...validService, owner: '64b7f0f2f2f2f2f2f2f2f2f2' });

    expect(res.status).toBe(201);
    expect(res.body.data.service.owner).toBe(user._id);
    expect(res.body.data.service.incidentCount).toBe(0);
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/services').send(validService);
    expect(res.status).toBe(401);
  });

  it('rejects invalid data', async () => {
    const { token } = await registerUser();

    const missingName = await request(app).post('/api/services').set(auth(token)).send({ environment: 'Production' });
    expect(missingName.status).toBe(400);

    const badEnvironment = await request(app)
      .post('/api/services')
      .set(auth(token))
      .send({ ...validService, environment: 'Moon' });
    expect(badEnvironment.status).toBe(400);
  });

  it('rejects the same name in the same environment', async () => {
    const { token } = await registerUser();
    await request(app).post('/api/services').set(auth(token)).send(validService);
    const res = await request(app).post('/api/services').set(auth(token)).send(validService);

    expect(res.status).toBe(409);
  });
});

describe('Service retrieval and ownership', () => {
  it('lists only the current user\'s services with incident counts', async () => {
    const userA = await registerUser();
    const userB = await registerUser();
    const serviceA = await createService(userA.token);
    await createService(userB.token);
    await createIncident(userA.token, serviceA._id);
    await createIncident(userA.token, serviceA._id);

    const res = await request(app).get('/api/services').set(auth(userA.token));

    expect(res.status).toBe(200);
    expect(res.body.data.services).toHaveLength(1);
    expect(res.body.data.services[0].incidentCount).toBe(2);
    expect(res.body.data.services[0].activeIncidentCount).toBe(2);
  });

  it('gets one service, but another user gets 404', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const service = await createService(owner.token);

    const ok = await request(app).get(`/api/services/${service._id}`).set(auth(owner.token));
    expect(ok.status).toBe(200);

    const forbidden = await request(app).get(`/api/services/${service._id}`).set(auth(other.token));
    expect(forbidden.status).toBe(404);
  });

  it('returns 400 for an invalid ObjectId', async () => {
    const { token } = await registerUser();
    const res = await request(app).get('/api/services/not-an-id').set(auth(token));
    expect(res.status).toBe(400);
  });
});

describe('Service update', () => {
  it('updates allowed fields', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set(auth(token))
      .send({ name: 'Renamed Service', environment: 'Staging' });

    expect(res.status).toBe(200);
    expect(res.body.data.service.name).toBe('Renamed Service');
    expect(res.body.data.service.environment).toBe('Staging');
  });

  it('rejects protected fields such as owner', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set(auth(token))
      .send({ owner: '64b7f0f2f2f2f2f2f2f2f2f2' });

    expect(res.status).toBe(400);
  });

  it('does not let another user update the service', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const service = await createService(owner.token);
    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set(auth(other.token))
      .send({ name: 'Hijacked' });

    expect(res.status).toBe(404);
  });
});

describe('Service deletion', () => {
  it('deletes a service that has no incidents', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    const res = await request(app).delete(`/api/services/${service._id}`).set(auth(token));

    expect(res.status).toBe(200);
    const after = await request(app).get(`/api/services/${service._id}`).set(auth(token));
    expect(after.status).toBe(404);
  });

  it('blocks deletion while incidents reference the service', async () => {
    const { token } = await registerUser();
    const service = await createService(token);
    await createIncident(token, service._id);
    const res = await request(app).delete(`/api/services/${service._id}`).set(auth(token));

    expect(res.status).toBe(409);
  });

  it('does not let another user delete the service', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const service = await createService(owner.token);
    const res = await request(app).delete(`/api/services/${service._id}`).set(auth(other.token));

    expect(res.status).toBe(404);
  });
});