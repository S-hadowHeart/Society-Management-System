const express = require('express');
const router = express.Router();

const {
  monthlyCollection,
  pendingBillsReport,
  resolvedComplaintsReport,
  activeResidentsReport,
  complaintStatistics,
} = require('../controllers/report.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate, authorize('ADMIN'));

router.get('/monthly-collection', monthlyCollection);
router.get('/pending-bills', pendingBillsReport);
router.get('/resolved-complaints', resolvedComplaintsReport);
router.get('/active-residents', activeResidentsReport);
router.get('/complaint-statistics', complaintStatistics);

module.exports = router;
