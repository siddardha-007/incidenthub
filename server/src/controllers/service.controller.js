import * as serviceService from '../services/service.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function createService(req, res) {
  const service = await serviceService.createService(req.user._id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Service created', data: { service } });
}

export async function listServices(req, res) {
  const services = await serviceService.listServices(req.user._id);
  sendSuccess(res, { message: 'Services retrieved', data: { services } });
}

export async function getService(req, res) {
  const service = await serviceService.getService(req.user._id, req.params.id);
  sendSuccess(res, { message: 'Service retrieved', data: { service } });
}

export async function updateService(req, res) {
  const service = await serviceService.updateService(req.user._id, req.params.id, req.body);
  sendSuccess(res, { message: 'Service updated', data: { service } });
}

export async function deleteService(req, res) {
  await serviceService.deleteService(req.user._id, req.params.id);
  sendSuccess(res, { message: 'Service deleted' });
}