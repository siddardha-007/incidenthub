import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { Incident } from '../src/models/incident.model.js';
import { updateIncident } from '../src/services/incident.service.js';
import { auth, changeStatus, createIncident, createService, registerUser } from './helpers.js';

async function setup() {
  const { token, user } = await registerUser();
  const service = await createService(token);
  const incident = await createIncident(token, service._id);
  return { token, user, incident };
}

const getIncident = async (token, id) =>
  (await request(app).get(`/api/incidents/${id}`).set(auth(token))).body.data.incident;

describe('Valid transitions', () => {
  it('moves Open to Investigating and records history', async () => {
    const { token, user, incident } = await setup();
    const res = await changeStatus(token, incident._id, { status: 'Investigating', note: 'Looking at logs' });

    expect(res.status).toBe(200);
    const updated = res.body.data.incident;
    expect(updated.status).toBe('Investigating');
    expect(updated.activityHistory).toHaveLength(2);
    expect(updated.activityHistory[1]).toMatchObject({
      action: 'Status changed',
      previousStatus: 'Open',
      newStatus: 'Investigating',
      note: 'Looking at logs',
    });
    expect(updated.activityHistory[1].performedBy._id).toBe(user._id);
    expect(updated.activityHistory[1].timestamp).toEqual(expect.any(String));
  });

  it('supports Investigating to Monitoring and back', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });
    const monitoring = await changeStatus(token, incident._id, { status: 'Monitoring' });
    const back = await changeStatus(token, incident._id, { status: 'Investigating' });

    expect(monitoring.status).toBe(200);
    expect(back.status).toBe(200);
    expect(back.body.data.incident.activityHistory).toHaveLength(4);
  });
});

describe('Invalid transitions', () => {
  it.each([
    ['Open', 'Resolved'],
    ['Open', 'Monitoring'],
    ['Open', 'Open'],
  ])('rejects %s to %s', async (_from, to) => {
    const { token, incident } = await setup();
    const res = await changeStatus(token, incident._id, { status: to, resolutionNotes: 'Should not matter' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Invalid status transition/);
    expect((await getIncident(token, incident._id)).status).toBe('Open');
  });

  it('rejects an unknown status value', async () => {
    const { token, incident } = await setup();
    const res = await changeStatus(token, incident._id, { status: 'Closed' });
    expect(res.status).toBe(400);
  });

  it('does not allow a resolved incident to go anywhere except Open', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });
    await changeStatus(token, incident._id, { status: 'Resolved', resolutionNotes: 'Fixed the config' });
    const res = await changeStatus(token, incident._id, { status: 'Monitoring' });

    expect(res.status).toBe(400);
  });

  it('hides other users\' incidents', async () => {
    const { incident } = await setup();
    const other = await registerUser();
    const res = await changeStatus(other.token, incident._id, { status: 'Investigating' });

    expect(res.status).toBe(404);
  });
});

describe('Resolution rules', () => {
  it('requires resolution notes', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });

    const missing = await changeStatus(token, incident._id, { status: 'Resolved' });
    const blank = await changeStatus(token, incident._id, { status: 'Resolved', resolutionNotes: '   ' });

    expect(missing.status).toBe(400);
    expect(missing.body.message).toMatch(/Resolution notes/);
    expect(blank.status).toBe(400);
    expect((await getIncident(token, incident._id)).status).toBe('Investigating');
  });

  it('resolves with notes, sets resolvedAt and keeps the notes in history', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });
    const res = await changeStatus(token, incident._id, {
      status: 'Resolved',
      resolutionNotes: 'Rolled back the faulty deployment',
      rootCause: 'Bad configuration value',
    });

    expect(res.status).toBe(200);
    const resolved = res.body.data.incident;
    expect(resolved.status).toBe('Resolved');
    expect(resolved.resolvedAt).toEqual(expect.any(String));
    expect(resolved.resolutionNotes).toBe('Rolled back the faulty deployment');
    expect(resolved.rootCause).toBe('Bad configuration value');
    expect(resolved.activityHistory.at(-1)).toMatchObject({
      action: 'Incident resolved',
      note: 'Rolled back the faulty deployment',
    });
  });

  it('reopens a resolved incident: clears resolvedAt but keeps history', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });
    await changeStatus(token, incident._id, { status: 'Resolved', resolutionNotes: 'Restarted the service' });
    const res = await changeStatus(token, incident._id, { status: 'Open', note: 'Problem is back' });

    expect(res.status).toBe(200);
    const reopened = res.body.data.incident;
    expect(reopened.status).toBe('Open');
    expect(reopened.resolvedAt).toBeNull();
    expect(reopened.resolutionNotes).toBe('');
    expect(reopened.activityHistory).toHaveLength(4);
    expect(reopened.activityHistory.at(-1)).toMatchObject({ action: 'Incident reopened', previousStatus: 'Resolved', newStatus: 'Open' });
    // the earlier resolution is still visible in the history
    expect(reopened.activityHistory[2].note).toBe('Restarted the service');
  });

  it('clears an existing root cause when resolving a reopened incident', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });
    await changeStatus(token, incident._id, {
      status: 'Resolved',
      resolutionNotes: 'First resolution',
      rootCause: 'Database pool exhaustion',
    });
    await changeStatus(token, incident._id, { status: 'Open', note: 'Problem returned' });

    const res = await changeStatus(token, incident._id, { status: 'Investigating' });
    expect(res.status).toBe(200);

    const reResolved = await changeStatus(token, incident._id, {
      status: 'Resolved',
      resolutionNotes: 'Second resolution',
      rootCause: '',
    });

    expect(reResolved.status).toBe(200);
    expect(reResolved.body.data.incident.rootCause).toBe('');
  });

  it('preserves an existing root cause when rootCause is omitted while resolving', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });
    await changeStatus(token, incident._id, {
      status: 'Resolved',
      resolutionNotes: 'First resolution',
      rootCause: 'Bad deploy',
    });
    await changeStatus(token, incident._id, { status: 'Open' });
    await changeStatus(token, incident._id, { status: 'Investigating' });

    const reResolved = await changeStatus(token, incident._id, {
      status: 'Resolved',
      resolutionNotes: 'Second resolution',
    });

    expect(reResolved.status).toBe(200);
    expect(reResolved.body.data.incident.rootCause).toBe('Bad deploy');
  });
});

describe('Concurrent general updates', () => {
  it('does not let a stale resolved edit restore resolution notes after reopening', async () => {
    const { token, incident } = await setup();
    await changeStatus(token, incident._id, { status: 'Investigating' });
    await changeStatus(token, incident._id, {
      status: 'Resolved',
      resolutionNotes: 'Original resolution',
      rootCause: 'Original root cause',
    });
    await changeStatus(token, incident._id, { status: 'Open', note: 'Problem returned' });

    const staleFind = vi.spyOn(Incident, 'findOne').mockResolvedValueOnce({
      _id: incident._id,
      status: 'Resolved',
    });
    const staleUpdate = vi
      .spyOn(Incident, 'findOneAndUpdate')
      .mockReturnValueOnce({ populate: vi.fn().mockResolvedValue(null) });

    await expect(
      updateIncident(token, incident._id, { resolutionNotes: 'Original resolution' })
    ).rejects.toMatchObject({ statusCode: 409 });

    expect(staleUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ _id: incident._id, status: 'Resolved' }),
      { $set: { resolutionNotes: 'Original resolution' } },
      { returnDocument: 'after', runValidators: true }
    );

    staleUpdate.mockRestore();
    staleFind.mockRestore();

    const reopened = await getIncident(token, incident._id);
    expect(reopened.status).toBe('Open');
    expect(reopened.resolutionNotes).toBe('');
  });
});

describe('Concurrent transitions', () => {
  it('lets exactly one of two simultaneous identical transitions succeed', async () => {
    const { token, incident } = await setup();

    const [first, second] = await Promise.all([
      changeStatus(token, incident._id, { status: 'Investigating' }),
      changeStatus(token, incident._id, { status: 'Investigating' }),
    ]);

    const statuses = [first.status, second.status];
    expect(statuses.filter((code) => code === 200)).toHaveLength(1);
    // The loser either hit the atomic filter (409) or read the already-updated status (400).
    expect([400, 409]).toContain(statuses.find((code) => code !== 200));

    const stored = await getIncident(token, incident._id);
    expect(stored.status).toBe('Investigating');
    expect(stored.activityHistory).toHaveLength(2); // no duplicate history entry
  });
});