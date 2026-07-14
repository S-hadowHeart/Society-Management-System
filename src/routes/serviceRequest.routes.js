const express = require('express');
const router = express.Router();

const {
  createServiceRequest,
  listServiceRequests,
  getServiceRequest,
  updateServiceRequestStatus,
} = require('../controllers/serviceRequest.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  createServiceRequestSchema,
  updateServiceRequestStatusSchema,
} = require('../validators/serviceRequest.validator');
const { idParamSchema } = require('../validators/resident.validator');

router.use(authenticate);

router.post('/', authorize('RESIDENT'), validate({ body: createServiceRequestSchema }), createServiceRequest);
router.get('/', listServiceRequests);
router.get('/:id', validate({ params: idParamSchema }), getServiceRequest);
router.put(
  '/:id/status',
  authorize('ADMIN', 'COMMITTEE'),
  validate({ params: idParamSchema, body: updateServiceRequestStatusSchema }),
  updateServiceRequestStatus
);

module.exports = router;
