const express = require('express');
const router = express.Router();

const {
  createCommitteeMember,
  listCommitteeMembers,
  getCommitteeMember,
  updateCommitteeMember,
  deleteCommitteeMember,
} = require('../controllers/committee.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createCommitteeSchema, updateCommitteeSchema } = require('../validators/committee.validator');
const { idParamSchema } = require('../validators/resident.validator');

router.use(authenticate);

router.post('/', authorize('ADMIN'), validate({ body: createCommitteeSchema }), createCommitteeMember);
router.get('/', authorize('ADMIN'), listCommitteeMembers);
router.get('/:id', authorize('ADMIN'), validate({ params: idParamSchema }), getCommitteeMember);
router.put(
  '/:id',
  authorize('ADMIN'),
  validate({ params: idParamSchema, body: updateCommitteeSchema }),
  updateCommitteeMember
);
router.delete('/:id', authorize('ADMIN'), validate({ params: idParamSchema }), deleteCommitteeMember);

module.exports = router;
