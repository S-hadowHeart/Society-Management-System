const express = require('express');
const router = express.Router();

const { listAuditLogs } = require('../controllers/auditLog.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate, authorize('ADMIN'));

router.get('/', listAuditLogs);

module.exports = router;
