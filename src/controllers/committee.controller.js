const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

const committeeSelect = {
  id: true,
  email: true,
  isActive: true,
  createdAt: true,
  committeeMember: true,
};

// POST /committee  (Admin)
const createCommitteeMember = asyncHandler(async (req, res) => {
  const { email, password, name, phone, designation, canPublishAnnouncement } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw ApiError.conflict('A user with this email already exists');

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      role: 'COMMITTEE',
      committeeMember: {
        create: { name, phone, designation, canPublishAnnouncement },
      },
    },
    select: committeeSelect,
  });

  await req.audit('CREATED_COMMITTEE_MEMBER', 'COMMITTEE');
  return new ApiResponse(201, user, 'Committee member created successfully').send(res);
});

// GET /committee  (Admin)
const listCommitteeMembers = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);

  const where = { role: 'COMMITTEE' };
  const [items, totalCount] = await Promise.all([
    prisma.user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, select: committeeSelect }),
    prisma.user.count({ where }),
  ]);

  return new ApiResponse(200, items, 'Committee members fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

// GET /committee/:id
const getCommitteeMember = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const user = await prisma.user.findFirst({ where: { id, role: 'COMMITTEE' }, select: committeeSelect });
  if (!user) throw ApiError.notFound('Committee member not found');
  return new ApiResponse(200, user).send(res);
});

// PUT /committee/:id  (Admin)
const updateCommitteeMember = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.user.findFirst({ where: { id, role: 'COMMITTEE' } });
  if (!existing) throw ApiError.notFound('Committee member not found');

  const { isActive, ...memberFields } = req.body;

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(typeof isActive === 'boolean' ? { isActive } : {}),
      committeeMember: { update: memberFields },
    },
    select: committeeSelect,
  });

  await req.audit('UPDATED_COMMITTEE_MEMBER', 'COMMITTEE');
  return new ApiResponse(200, user, 'Committee member updated successfully').send(res);
});

// DELETE /committee/:id  (Admin)
const deleteCommitteeMember = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.user.findFirst({ where: { id, role: 'COMMITTEE' } });
  if (!existing) throw ApiError.notFound('Committee member not found');

  await prisma.user.delete({ where: { id } });
  await req.audit('DELETED_COMMITTEE_MEMBER', 'COMMITTEE');
  return new ApiResponse(200, null, 'Committee member removed successfully').send(res);
});

module.exports = {
  createCommitteeMember,
  listCommitteeMembers,
  getCommitteeMember,
  updateCommitteeMember,
  deleteCommitteeMember,
};
