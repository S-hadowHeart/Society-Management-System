const express = require('express');
const router = express.Router();

const {
  createComplaint,
  listComplaints,
  getComplaint,
  assignComplaint,
  updateComplaintStatus,
  deleteComplaint,
} = require('../controllers/complaint.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const {
  createComplaintSchema,
  assignComplaintSchema,
  updateComplaintStatusSchema,
} = require('../validators/complaint.validator');
const { idParamSchema } = require('../validators/resident.validator');

router.use(authenticate);

router.post(
  '/',
  authorize('RESIDENT'),
  upload.array('images', 5),
  validate({ body: createComplaintSchema }),
  createComplaint
);
router.get('/', listComplaints);
router.get('/:id', validate({ params: idParamSchema }), getComplaint);
router.put(
  '/:id/assign',
  authorize('ADMIN'),
  validate({ params: idParamSchema, body: assignComplaintSchema }),
  assignComplaint
);
router.put(
  '/:id/status',
  authorize('ADMIN', 'COMMITTEE'),
  validate({ params: idParamSchema, body: updateComplaintStatusSchema }),
  updateComplaintStatus
);
router.delete('/:id', authorize('ADMIN'), validate({ params: idParamSchema }), deleteComplaint);

module.exports = router;
