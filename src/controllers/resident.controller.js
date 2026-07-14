const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

const residentSelect = {
  id: true,
  email: true,
  isActive: true,
  createdAt: true,
  resident: true,
};

// POST /residents  (Admin)
const createResident = asyncHandler(async (req, res) => {
  const { email, password, name, phone, flatNumber, building, familyMembers, occupation, photo } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw ApiError.conflict('A user with this email already exists');

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      role: 'RESIDENT',
      resident: {
        create: { name, phone, flatNumber, building, familyMembers, occupation, photo },
      },
    },
    select: residentSelect,
  });

  await req.audit('CREATED_RESIDENT', 'RESIDENT');
  return new ApiResponse(201, user, 'Resident created successfully').send(res);
});

// GET /residents  (Admin, Committee)
const listResidents = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);
  const { search, building } = req.query;

  const where = {
    role: 'RESIDENT',
    resident: {
      ...(building ? { building } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { flatNumber: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
  };

  const [items, totalCount] = await Promise.all([
    prisma.user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, select: residentSelect }),
    prisma.user.count({ where }),
  ]);

  return new ApiResponse(200, items, 'Residents fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

// GET /residents/:id
const getResident = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const user = await prisma.user.findFirst({
    where: { id, role: 'RESIDENT' },
    select: residentSelect,
  });
  if (!user) throw ApiError.notFound('Resident not found');

  // Residents may only view their own profile.
  if (req.user.role === 'RESIDENT' && req.user.id !== id) {
    throw ApiError.forbidden('You can only view your own profile');
  }

  return new ApiResponse(200, user).send(res);
});

// PUT /residents/:id
const updateResident = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);

  if (req.user.role === 'RESIDENT' && req.user.id !== id) {
    throw ApiError.forbidden('You can only update your own profile');
  }

  const existing = await prisma.user.findFirst({ where: { id, role: 'RESIDENT' } });
  if (!existing) throw ApiError.notFound('Resident not found');

  const { isActive, ...residentFields } = req.body;

  // Only Admin may activate/deactivate an account.
  const userUpdateData = {};
  if (typeof isActive === 'boolean' && req.user.role === 'ADMIN') {
    userUpdateData.isActive = isActive;
  }

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...userUpdateData,
      resident: { update: residentFields },
    },
    select: residentSelect,
  });

  await req.audit('UPDATED_RESIDENT', 'RESIDENT');
  return new ApiResponse(200, user, 'Resident updated successfully').send(res);
});

// DELETE /residents/:id  (Admin)
const deleteResident = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.user.findFirst({ where: { id, role: 'RESIDENT' } });
  if (!existing) throw ApiError.notFound('Resident not found');

  await prisma.user.delete({ where: { id } });
  await req.audit('DELETED_RESIDENT', 'RESIDENT');
  return new ApiResponse(200, null, 'Resident deleted successfully').send(res);
});

module.exports = { createResident, listResidents, getResident, updateResident, deleteResident };
