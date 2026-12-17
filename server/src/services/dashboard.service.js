import { Incident } from '../models/incident.model.js';
import { Service } from '../models/service.model.js';
import { SEVERITIES, STATUSES } from '../constants/index.js';
import { toObjectId } from '../utils/helpers.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const SERVICE_FIELDS = 'name environment';

// Last 7 calendar days (UTC) as YYYY-MM-DD, oldest first.
const getLastSevenDays = () =>
  Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * DAY_MS).toISOString().slice(0, 10));

// Turn grouped rows into a full list so categories with zero incidents still appear.
const fillCounts = (rows, labels, key) =>
  labels.map((label) => ({ [key]: label, count: rows.find((row) => row._id === label)?.count ?? 0 }));

export async function getDashboardStats(userId) {
  const ownerId = toObjectId(userId);
  const mine = { reportedBy: ownerId };
  const active = { ...mine, status: { $ne: 'Resolved' } };
  const days = getLastSevenDays();
  const trendStart = new Date(`${days[0]}T00:00:00.000Z`);

  const [
    totalIncidents,
    activeIncidents,
    criticalActiveIncidents,
    resolvedIncidents,
    totalServices,
    resolutionRows,
    severityRows,
    statusRows,
    trendRows,
    recentIncidents,
    criticalIncidents,
    serviceIncidentCounts,
  ] = await Promise.all([
    Incident.countDocuments(mine),
    Incident.countDocuments(active),
    Incident.countDocuments({ ...active, severity: 'Critical' }),
    Incident.countDocuments({ ...mine, status: 'Resolved' }),
    Service.countDocuments({ owner: ownerId }),

    // Average of (resolvedAt - createdAt) for currently resolved incidents
    Incident.aggregate([
      { $match: { ...mine, status: 'Resolved', resolvedAt: { $ne: null } } },
      { $group: { _id: null, averageMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
    ]),

    Incident.aggregate([{ $match: mine }, { $group: { _id: '$severity', count: { $sum: 1 } } }]),
    Incident.aggregate([{ $match: mine }, { $group: { _id: '$status', count: { $sum: 1 } } }]),

    Incident.aggregate([
      { $match: { ...mine, createdAt: { $gte: trendStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),

    Incident.find(mine).sort({ createdAt: -1 }).limit(5).populate('service', SERVICE_FIELDS),
    Incident.find({ ...active, severity: 'Critical' })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('service', SERVICE_FIELDS),

    // Start from services so services with zero incidents are included too.
    Service.aggregate([
      { $match: { owner: ownerId } },
      { $lookup: { from: Incident.collection.name, localField: '_id', foreignField: 'service', as: 'incidents' } },
      {
        $project: {
          _id: 0,
          serviceId: '$_id',
          name: 1,
          environment: 1,
          totalIncidents: { $size: '$incidents' },
          activeIncidents: {
            $size: { $filter: { input: '$incidents', as: 'i', cond: { $ne: ['$$i.status', 'Resolved'] } } },
          },
        },
      },
      { $sort: { totalIncidents: -1, name: 1 } },
    ]),
  ]);

  // null (not 0) when nothing is resolved, so the UI can show "N/A" instead of a fake number.
  const averageMs = resolutionRows[0]?.averageMs;
  const averageResolutionTimeHours = averageMs == null ? null : Math.round((averageMs / HOUR_MS) * 100) / 100;

  return {
    summary: {
      totalIncidents,
      activeIncidents,
      criticalActiveIncidents,
      resolvedIncidents,
      totalServices,
      averageResolutionTimeHours,
    },
    incidentsBySeverity: fillCounts(severityRows, SEVERITIES, 'severity'),
    incidentsByStatus: fillCounts(statusRows, STATUSES, 'status'),
    incidentTrend: days.map((date) => ({ date, count: trendRows.find((row) => row._id === date)?.count ?? 0 })),
    recentIncidents,
    criticalIncidents,
    serviceIncidentCounts,
  };
}