const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

const includeCreator = {
  createdBy: { select: { id: true, email: true, role: true } },
};

// POST /announcements  (Admin, Committee-with-permission)
const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, description } = req.body;

  const announcement = await prisma.announcement.create({
    data: { title, description, createdById: req.user.id },
    include: includeCreator,
  });

  await req.audit('CREATED_ANNOUNCEMENT', 'ANNOUNCEMENT');
  return new ApiResponse(201, announcement, 'Announcement published').send(res);
});

// GET /announcements  (all authenticated users)
const listAnnouncements = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);

  const [items, totalCount] = await Promise.all([
    prisma.announcement.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: includeCreator,
    }),
    prisma.announcement.count(),
  ]);

  return new ApiResponse(200, items, 'Announcements fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

// GET /announcements/:id
const getAnnouncement = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const announcement = await prisma.announcement.findUnique({ where: { id }, include: includeCreator });
  if (!announcement) throw ApiError.notFound('Announcement not found');
  return new ApiResponse(200, announcement).send(res);
});

// PUT /announcements/:id  (Admin, or the Committee member who created it)
const updateAnnouncement = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const announcement = await prisma.announcement.findUnique({ where: { id } });
  if (!announcement) throw ApiError.notFound('Announcement not found');

  if (req.user.role !== 'ADMIN' && announcement.createdById !== req.user.id) {
    throw ApiError.forbidden('You can only edit announcements you created');
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: req.body,
    include: includeCreator,
  });

  await req.audit('UPDATED_ANNOUNCEMENT', 'ANNOUNCEMENT');
  return new ApiResponse(200, updated, 'Announcement updated').send(res);
});

// DELETE /announcements/:id  (Admin, or the Committee member who created it)
const deleteAnnouncement = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const announcement = await prisma.announcement.findUnique({ where: { id } });
  if (!announcement) throw ApiError.notFound('Announcement not found');

  if (req.user.role !== 'ADMIN' && announcement.createdById !== req.user.id) {
    throw ApiError.forbidden('You can only delete announcements you created');
  }

  await prisma.announcement.delete({ where: { id } });
  await req.audit('DELETED_ANNOUNCEMENT', 'ANNOUNCEMENT');
  return new ApiResponse(200, null, 'Announcement deleted').send(res);
});

module.exports = {
  createAnnouncement,
  listAnnouncements,
  getAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
