const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

const includeRequester = {
  requestedBy: { select: { id: true, email: true, resident: { select: { name: true, flatNumber: true } } } },
};

// POST /services  (Resident)
const createServiceRequest = asyncHandler(async (req, res) => {
  const { type, description } = req.body;

  const request = await prisma.serviceRequest.create({
    data: { type, description, requestedById: req.user.id },
    include: includeRequester,
  });

  await req.audit('CREATED_SERVICE_REQUEST', 'SERVICE_REQUEST');
  return new ApiResponse(201, request, 'Service request submitted').send(res);
});

// GET /services
// Admin/Committee: all. Resident: only their own.
const listServiceRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);
  const { status } = req.query;

  const where = {
    ...(status ? { status } : {}),
    ...(req.user.role === 'RESIDENT' ? { requestedById: req.user.id } : {}),
  };

  const [items, totalCount] = await Promise.all([
    prisma.serviceRequest.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: includeRequester }),
    prisma.serviceRequest.count({ where }),
  ]);

  return new ApiResponse(200, items, 'Service requests fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

// GET /services/:id
const getServiceRequest = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const request = await prisma.serviceRequest.findUnique({ where: { id }, include: includeRequester });
  if (!request) throw ApiError.notFound('Service request not found');

  if (req.user.role === 'RESIDENT' && request.requestedById !== req.user.id) {
    throw ApiError.forbidden('You can only view your own service requests');
  }

  return new ApiResponse(200, request).send(res);
});

// PUT /services/:id/status  (Admin approves/rejects, Committee marks completed)
const updateServiceRequestStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;

  const request = await prisma.serviceRequest.findUnique({ where: { id } });
  if (!request) throw ApiError.notFound('Service request not found');

  if (req.user.role === 'COMMITTEE' && !['COMPLETED'].includes(status)) {
    throw ApiError.forbidden('Committee members may only mark requests as completed');
  }
  if (req.user.role === 'COMMITTEE' && request.status !== 'APPROVED') {
    throw ApiError.badRequest('Only approved requests can be marked completed');
  }

  const updated = await prisma.serviceRequest.update({ where: { id }, data: { status }, include: includeRequester });

  await req.audit(`SERVICE_REQUEST_${status}`, 'SERVICE_REQUEST');
  return new ApiResponse(200, updated, 'Service request status updated').send(res);
});

module.exports = { createServiceRequest, listServiceRequests, getServiceRequest, updateServiceRequestStatus };
