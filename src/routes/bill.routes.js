const express = require('express');
const router = express.Router();

const { createBill, listBills, getBill, updateBill, deleteBill } = require('../controllers/bill.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createBillSchema, updateBillSchema } = require('../validators/bill.validator');
const { idParamSchema } = require('../validators/resident.validator');

router.use(authenticate);

router.post('/', authorize('ADMIN'), validate({ body: createBillSchema }), createBill);
router.get('/', listBills);
router.get('/:id', validate({ params: idParamSchema }), getBill);
router.put('/:id', authorize('ADMIN'), validate({ params: idParamSchema, body: updateBillSchema }), updateBill);
router.delete('/:id', authorize('ADMIN'), validate({ params: idParamSchema }), deleteBill);

module.exports = router;
