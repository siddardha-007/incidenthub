import { Router } from 'express';
import * as controller from '../controllers/service.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import { createServiceSchema, updateServiceSchema } from '../validators/service.validator.js';

const router = Router();

router.use(authenticate); // every service route requires a valid token

router.post('/', validate({ body: createServiceSchema }), controller.createService);
router.get('/', controller.listServices);
router.get('/:id', validate({ params: idParamSchema }), controller.getService);
router.patch('/:id', validate({ params: idParamSchema, body: updateServiceSchema }), controller.updateService);
router.delete('/:id', validate({ params: idParamSchema }), controller.deleteService);

export default router;