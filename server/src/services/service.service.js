import { Service } from '../models/service.model.js';
import { Incident } from '../models/incident.model.js';
import { AppError } from '../utils/AppError.js';
import { pick, toObjectId } from '../utils/helpers.js';

const EDITABLE_FIELDS = ['name', 'description', 'environment'];

async function findOwnedService(serviceId, userId) {
  // Filtering by owner means other users' services look like they don't exist (404).
  const service = await Service.findOne({ _id: serviceId, owner: userId });
  if (!service) throw new AppError('Service not found', 404);
  return service;
}

async function withCounts(service) {
  const [incidentCount, activeIncidentCount] = await Promise.all([
    Incident.countDocuments({ service: service._id }),
    Incident.countDocuments({ service: service._id, status: { $ne: 'Resolved' } }),
  ]);
  return { ...service.toJSON(), incidentCount, activeIncidentCount };
}

export async function createService(userId, data) {
  const service = await Service.create({ ...pick(data, EDITABLE_FIELDS), owner: userId });
  return withCounts(service);
}

export async function listServices(userId) {
  // One aggregation counts incidents for all services instead of one query per service.
  const [services, counts] = await Promise.all([
    Service.find({ owner: userId }).sort({ createdAt: -1 }),
    Incident.aggregate([
      { $match: { reportedBy: toObjectId(userId) } },
      {
        $group: {
          _id: '$service',
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const countsByService = new Map(counts.map((row) => [String(row._id), row]));
  return services.map((service) => {
    const row = countsByService.get(String(service._id));
    return {
      ...service.toJSON(),
      incidentCount: row?.total ?? 0,
      activeIncidentCount: row?.active ?? 0,
    };
  });
}

export async function getService(userId, serviceId) {
  return withCounts(await findOwnedService(serviceId, userId));
}

export async function updateService(userId, serviceId, data) {
  const service = await Service.findOneAndUpdate(
    { _id: serviceId, owner: userId },
    { $set: pick(data, EDITABLE_FIELDS) },
    { returnDocument: 'after', runValidators: true }
  );
  if (!service) throw new AppError('Service not found', 404);
  return withCounts(service);
}

export async function deleteService(userId, serviceId) {
  const service = await findOwnedService(serviceId, userId);

  if (await Incident.exists({ service: service._id })) {
    throw new AppError('Cannot delete a service that has incidents. Delete or reassign its incidents first.', 409);
  }
  await service.deleteOne();
}