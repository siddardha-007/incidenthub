import request from 'supertest';
import app from '../src/app.js';

let counter = 0;
const nextNumber = () => (counter += 1);

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

export async function registerUser(overrides = {}) {
  const n = nextNumber();
  const credentials = {
    name: `Test User ${n}`,
    email: `user${n}@example.com`,
    password: 'Password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(credentials);
  return { token: res.body.data.token, user: res.body.data.user, credentials };
}

export async function createService(token, overrides = {}) {
  const n = nextNumber();
  const res = await request(app)
    .post('/api/services')
    .set(auth(token))
    .send({ name: `Service ${n}`, description: 'Test service', environment: 'Production', ...overrides });
  return res.body.data.service;
}

export async function createIncident(token, serviceId, overrides = {}) {
  const res = await request(app)
    .post('/api/incidents')
    .set(auth(token))
    .send({
      title: 'Payment API returning HTTP 500 errors',
      description: 'Checkout requests are failing with HTTP 500.',
      service: serviceId,
      severity: 'High',
      ...overrides,
    });
  return res.body.data.incident;
}

export const changeStatus = (token, incidentId, body) =>
  request(app).patch(`/api/incidents/${incidentId}/status`).set(auth(token)).send(body);