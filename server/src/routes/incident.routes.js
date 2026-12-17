import { Router } from 'express';
import * as controller from '../controllers/incident.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
  changeStatusSchema,
  listIncidentsQuerySchema,
} from '../validators/incident.validator.js';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createIncidentSchema }), controller.createIncident);
router.get('/', validate({ query: listIncidentsQuerySchema }), controller.listIncidents);
router.get('/:id', validate({ params: idParamSchema }), controller.getIncident);
router.patch('/:id', validate({ params: idParamSchema, body: updateIncidentSchema }), controller.updateIncident);
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: changeStatusSchema }),
  controller.changeIncidentStatus
);
router.delete('/:id', validate({ params: idParamSchema }), controller.deleteIncident);

export default router;