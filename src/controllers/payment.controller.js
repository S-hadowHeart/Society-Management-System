const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

const includeRelations = {
  resident: { select: { id: true, email: true, resident: { select: { name: true, flatNumber: true } } } },
  bill: { select: { id: true, month: true, amount: true, status: true } },
};

// POST /payments  (Admin records a payment against a bill)
const createPayment = asyncHandler(async (req, res) => {
  const { billId, amount, paymentMode, transactionId, paymentDate, status } = req.body;

  const bill = await prisma.maintenanceBill.findUnique({ where: { id: billId } });
  if (!bill) throw ApiError.badRequest('billId must reference an existing bill');

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        billId,
        residentId: bill.residentId,
        amount,
        paymentMode,
        transactionId,
        paymentDate,
        status,
      },
      include: includeRelations,
    });

    if (status === 'SUCCESS') {
      await tx.maintenanceBill.update({ where: { id: billId }, data: { status: 'PAID' } });
    }

    return payment;
  });

  await req.audit('RECORDED_PAYMENT', 'PAYMENT');
  return new ApiResponse(201, result, 'Payment recorded successfully').send(res);
});

// GET /payments
// Admin: all. Resident: only their own.
const listPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);
  const { residentId, status } = req.query;

  const where = {
    ...(status ? { status } : {}),
    ...(residentId ? { residentId: Number(residentId) } : {}),
    ...(req.user.role === 'RESIDENT' ? { residentId: req.user.id } : {}),
  };

  const [items, totalCount] = await Promise.all([
    prisma.payment.findMany({ where, skip, take, orderBy: { paymentDate: 'desc' }, include: includeRelations }),
    prisma.payment.count({ where }),
  ]);

  return new ApiResponse(200, items, 'Payments fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

// GET /payments/:id
const getPayment = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const payment = await prisma.payment.findUnique({ where: { id }, include: includeRelations });
  if (!payment) throw ApiError.notFound('Payment not found');

  if (req.user.role === 'RESIDENT' && payment.residentId !== req.user.id) {
    throw ApiError.forbidden('You can only view your own payments');
  }

  return new ApiResponse(200, payment).send(res);
});

module.exports = { createPayment, listPayments, getPayment };
