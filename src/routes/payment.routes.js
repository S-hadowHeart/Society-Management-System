const express = require('express');
const router = express.Router();

const { createPayment, listPayments, getPayment } = require('../controllers/payment.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createPaymentSchema } = require('../validators/payment.validator');
const { idParamSchema } = require('../validators/resident.validator');

router.use(authenticate);

router.post('/', authorize('ADMIN'), validate({ body: createPaymentSchema }), createPayment);
router.get('/', listPayments);
router.get('/:id', validate({ params: idParamSchema }), getPayment);

module.exports = router;
