const express = require('express');
const router = express.Router();

const {
  createResident,
  listResidents,
  getResident,
  updateResident,
  deleteResident,
} = require('../controllers/resident.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  createResidentSchema,
  updateResidentSchema,
  idParamSchema,
} = require('../validators/resident.validator');

router.use(authenticate);

router.post('/', authorize('ADMIN'), validate({ body: createResidentSchema }), createResident);
router.get('/', authorize('ADMIN', 'COMMITTEE'), listResidents);
router.get('/:id', validate({ params: idParamSchema }), getResident);
router.put('/:id', validate({ params: idParamSchema, body: updateResidentSchema }), updateResident);
router.delete('/:id', authorize('ADMIN'), validate({ params: idParamSchema }), deleteResident);

module.exports = router;
