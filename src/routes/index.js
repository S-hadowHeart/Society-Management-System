const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/residents', require('./resident.routes'));
router.use('/committee', require('./committee.routes'));
router.use('/announcements', require('./announcement.routes'));
router.use('/complaints', require('./complaint.routes'));
router.use('/services', require('./serviceRequest.routes'));
router.use('/bills', require('./bill.routes'));
router.use('/payments', require('./payment.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/reports', require('./report.routes'));
router.use('/audit-logs', require('./auditLog.routes'));

router.get('/health', (req, res) => res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() }));

module.exports = router;
