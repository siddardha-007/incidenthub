import * as incidentService from '../services/incident.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function createIncident(req, res) {
  const incident = await incidentService.createIncident(req.user._id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Incident created', data: { incident } });
}

export async function listIncidents(req, res) {
  const { incidents, pagination } = await incidentService.listIncidents(req.user._id, req.validatedQuery);
  sendSuccess(res, { message: 'Incidents retrieved', data: { incidents }, pagination });
}

export async function getIncident(req, res) {
  const incident = await incidentService.getIncident(req.user._id, req.params.id);
  sendSuccess(res, { message: 'Incident retrieved', data: { incident } });
}

export async function updateIncident(req, res) {
  const incident = await incidentService.updateIncident(req.user._id, req.params.id, req.body);
  sendSuccess(res, { message: 'Incident updated', data: { incident } });
}

export async function changeIncidentStatus(req, res) {
  const incident = await incidentService.changeStatus(req.user._id, req.params.id, req.body);
  sendSuccess(res, { message: `Incident status changed to ${incident.status}`, data: { incident } });
}

export async function deleteIncident(req, res) {
  await incidentService.deleteIncident(req.user._id, req.params.id);
  sendSuccess(res, { message: 'Incident deleted' });
}