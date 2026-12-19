import { Incident } from '../models/incident.model.js';
import { Service } from '../models/service.model.js';
import { SEVERITY_RANK, STATUS_TRANSITIONS } from '../constants/index.js';
import { AppError } from '../utils/AppError.js';
import { buildPagination, escapeRegex, generateIncidentRef, pick } from '../utils/helpers.js';

const SERVICE_FIELDS = 'name environment';
const MAX_REF_ATTEMPTS = 5;
const EDITABLE_FIELDS = ['title', 'description', 'service', 'severity', 'rootCause', 'resolutionNotes'];

// Populate config for single-incident responses (names instead of raw ids).
const DETAIL_POPULATE = [
  { path: 'service', select: SERVICE_FIELDS },
  { path: 'reportedBy', select: 'name' },
  { path: 'activityHistory.performedBy', select: 'name' },
];

async function assertServiceOwnedBy(serviceId, userId) {
  if (!(await Service.exists({ _id: serviceId, owner: userId }))) {
    throw new AppError('Service not found or does not belong to you', 400);
  }
}

async function findOwnedIncident(incidentId, userId) {
  const incident = await Incident.findOne({ _id: incidentId, reportedBy: userId });
  if (!incident) throw new AppError('Incident not found', 404);
  return incident;
}

export async function createIncident(userId, data) {
  await assertServiceOwnedBy(data.service, userId);
  const fields = pick(data, ['title', 'description', 'service', 'severity']);

  // If a generated reference collides (very unlikely), the unique index rejects it and we retry.
  for (let attempt = 1; attempt <= MAX_REF_ATTEMPTS; attempt += 1) {
    try {
      const incident = await Incident.create({
        ...fields,
        incidentRef: generateIncidentRef(),
        status: 'Open',
        reportedBy: userId,
        activityHistory: [{ action: 'Incident reported', newStatus: 'Open', performedBy: userId }],
      });
      return await incident.populate(DETAIL_POPULATE);
    } catch (error) {
      const isRefCollision = error.code === 11000 && error.keyPattern?.incidentRef;
      if (!isRefCollision) throw error;
    }
  }
  throw new AppError('Could not generate a unique incident reference. Please try again.', 500);
}

export async function listIncidents(userId, query) {
  const { page, limit, search, severity, status, service, sortBy, order } = query;

  const filter = { reportedBy: userId }; // every query is scoped to the current user
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (service) filter.service = service;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i'); // escaped -> plain-text search
    filter.$or = [{ title: pattern }, { description: pattern }, { incidentRef: pattern }];
  }

  const direction = order === 'asc' ? 1 : -1;
  // "desc" severity = most urgent first (Critical -> Low), thanks to severityRank.
  const sort =
    sortBy === 'severity'
      ? { severityRank: direction, createdAt: -1 }
      : { createdAt: direction, _id: direction };

  const [incidents, totalItems] = await Promise.all([
    Incident.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('service', SERVICE_FIELDS),
    Incident.countDocuments(filter),
  ]);

  return { incidents, pagination: buildPagination(page, limit, totalItems) };
}

export async function getIncident(userId, incidentId) {
  const incident = await findOwnedIncident(incidentId, userId);
  return incident.populate(DETAIL_POPULATE);
}

export async function updateIncident(userId, incidentId, data) {
  const incident = await findOwnedIncident(incidentId, userId);
  const updates = pick(data, EDITABLE_FIELDS); // status & other protected fields can never get here

  if (updates.service) await assertServiceOwnedBy(updates.service, userId);

  // A resolved incident must always keep its resolution notes.
  if (incident.status === 'Resolved' && updates.resolutionNotes === '') {
    throw new AppError('Resolution notes cannot be empty for a resolved incident', 400);
  }

  if (incident.status !== 'Resolved') delete updates.resolutionNotes;
  const changes = { ...updates };
  if (updates.severity !== undefined) changes.severityRank = SEVERITY_RANK[updates.severity];

  const updated = await Incident.findOneAndUpdate(
    { _id: incident._id, reportedBy: userId, status: incident.status },
    { $set: changes },
    { returnDocument: 'after', runValidators: true }
  ).populate(DETAIL_POPULATE);

  if (!updated) {
    throw new AppError('Incident was changed by another request. Please reload and try again.', 409);
  }
  return updated;
}

export async function deleteIncident(userId, incidentId) {
  const incident = await findOwnedIncident(incidentId, userId);
  await incident.deleteOne();
}

/**
 * Lifecycle: validate the transition, then apply status + history in ONE atomic update.
 * The filter includes the status we read earlier. If another request changed the status
 * in the meantime, the filter no longer matches, nothing is written, and we return 409.
 */
export async function changeStatus(userId, incidentId, data) {
  const { status: newStatus, note, resolutionNotes, rootCause } = data;

  const incident = await findOwnedIncident(incidentId, userId);
  const currentStatus = incident.status;

  const allowedNext = STATUS_TRANSITIONS[currentStatus];
  if (!allowedNext.includes(newStatus)) {
    throw new AppError(
      `Invalid status transition: ${currentStatus} to ${newStatus}. Allowed: ${allowedNext.join(', ')}`,
      400
    );
  }

  const isResolving = newStatus === 'Resolved';
  const isReopening = currentStatus === 'Resolved' && newStatus === 'Open';

  if (isResolving && !resolutionNotes) {
    throw new AppError('Resolution notes are required to resolve an incident', 400);
  }

  const now = new Date();
  const changes = { status: newStatus };
  let action = 'Status changed';
  let activityNote = note ?? '';

  if (isResolving) {
    changes.resolvedAt = now;
    changes.resolutionNotes = resolutionNotes;
    if (rootCause !== undefined) changes.rootCause = rootCause;
    action = 'Incident resolved';
    activityNote = resolutionNotes; // kept in history even if the incident is reopened later
  }
  if (isReopening) {
    changes.resolvedAt = null;
    changes.resolutionNotes = '';
    action = 'Incident reopened';
  }

  const updated = await Incident.findOneAndUpdate(
    { _id: incident._id, reportedBy: userId, status: currentStatus },
    {
      $set: changes,
      $push: {
        activityHistory: {
          action,
          previousStatus: currentStatus,
          newStatus,
          performedBy: userId,
          note: activityNote,
          timestamp: now,
        },
      },
    },
    { returnDocument: 'after', runValidators: true }
  ).populate(DETAIL_POPULATE);

  if (!updated) {
    throw new AppError('Incident was changed by another request. Please reload and try again.', 409);
  }
  return updated;
}