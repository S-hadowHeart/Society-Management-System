const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

const includeResident = {
  resident: { select: { id: true, email: true, resident: { select: { name: true, flatNumber: true, building: true } } } },
};

// POST /bills  (Admin)
const createBill = asyncHandler(async (req, res) => {
  const { residentId, month, amount, dueDate, penalty } = req.body;

  const resident = await prisma.user.findFirst({ where: { id: residentId, role: 'RESIDENT' } });
  if (!resident) throw ApiError.badRequest('residentId must be a valid resident');

  const bill = await prisma.maintenanceBill.create({
    data: { residentId, month, amount, dueDate, penalty },
    include: includeResident,
  });

  await req.audit('CREATED_BILL', 'BILLING');
  return new ApiResponse(201, bill, 'Maintenance bill created').send(res);
});

// GET /bills
// Admin: all. Resident: only their own.
const listBills = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);
  const { status, month, residentId } = req.query;

  const where = {
    ...(status ? { status } : {}),
    ...(month ? { month } : {}),
    ...(residentId ? { residentId: Number(residentId) } : {}),
    ...(req.user.role === 'RESIDENT' ? { residentId: req.user.id } : {}),
  };

  const [items, totalCount] = await Promise.all([
    prisma.maintenanceBill.findMany({ where, skip, take, orderBy: { dueDate: 'desc' }, include: includeResident }),
    prisma.maintenanceBill.count({ where }),
  ]);

  return new ApiResponse(200, items, 'Bills fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

// GET /bills/:id
const getBill = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const bill = await prisma.maintenanceBill.findUnique({
    where: { id },
    include: { ...includeResident, payments: true },
  });
  if (!bill) throw ApiError.notFound('Bill not found');

  if (req.user.role === 'RESIDENT' && bill.residentId !== req.user.id) {
    throw ApiError.forbidden('You can only view your own bills');
  }

  return new ApiResponse(200, bill).send(res);
});

// PUT /bills/:id  (Admin)
const updateBill = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.maintenanceBill.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Bill not found');

  const updated = await prisma.maintenanceBill.update({ where: { id }, data: req.body, include: includeResident });

  await req.audit('UPDATED_BILL', 'BILLING');
  return new ApiResponse(200, updated, 'Bill updated').send(res);
});

// DELETE /bills/:id  (Admin)
const deleteBill = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.maintenanceBill.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Bill not found');

  await prisma.maintenanceBill.delete({ where: { id } });
  await req.audit('DELETED_BILL', 'BILLING');
  return new ApiResponse(200, null, 'Bill deleted').send(res);
});

module.exports = { createBill, listBills, getBill, updateBill, deleteBill };
