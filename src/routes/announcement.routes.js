const express = require('express');
const router = express.Router();

const {
  createAnnouncement,
  listAnnouncements,
  getAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} = require('../controllers/announcement.controller');
const { authenticate } = require('../middleware/auth');
const { authorizeAnnouncementCreation } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createAnnouncementSchema, updateAnnouncementSchema } = require('../validators/announcement.validator');
const { idParamSchema } = require('../validators/resident.validator');

router.use(authenticate);

router.post('/', authorizeAnnouncementCreation, validate({ body: createAnnouncementSchema }), createAnnouncement);
router.get('/', listAnnouncements);
router.get('/:id', validate({ params: idParamSchema }), getAnnouncement);
router.put(
  '/:id',
  authorizeAnnouncementCreation,
  validate({ params: idParamSchema, body: updateAnnouncementSchema }),
  updateAnnouncement
);
router.delete('/:id', authorizeAnnouncementCreation, validate({ params: idParamSchema }), deleteAnnouncement);

module.exports = router;
