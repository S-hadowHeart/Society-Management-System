const path = require('path');
const fs = require('fs');
const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

const complaintInclude = {
  resident: { select: { id: true, email: true, resident: { select: { name: true, flatNumber: true, building: true } } } },
  assignedTo: { select: { id: true, email: true, committeeMember: { select: { name: true } } } },
  images: true,
};

// POST /complaints  (Resident)
const createComplaint = asyncHandler(async (req, res) => {
  const { title, description, category, priority } = req.body;

  const complaint = await prisma.complaint.create({
    data: {
      title,
      description,
      category,
      priority,
      residentId: req.user.id,
    },
  });

  // Images uploaded via multer (field name: "images")
  if (req.files && req.files.length > 0) {
    await prisma.complaintImage.createMany({
      data: req.files.map((f) => ({
        complaintId: complaint.id,
        imagePath: `/uploads/complaints/${f.filename}`,
      })),
    });
  }

  const full = await prisma.complaint.findUnique({ where: { id: complaint.id }, include: complaintInclude });

  await req.audit('CREATED_COMPLAINT', 'COMPLAINT');
  return new ApiResponse(201, full, 'Complaint submitted successfully').send(res);
});

// GET /complaints
// Admin: all complaints. Committee: only assigned to them. Resident: only their own.
const listComplaints = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);
  const { status, priority, search } = req.query;

  const where = {
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(search
      ? { OR: [{ title: { contains: search, mode: 'insensitive' } }, { category: { contains: search, mode: 'insensitive' } }] }
      : {}),
  };

  if (req.user.role === 'RESIDENT') where.residentId = req.user.id;
  if (req.user.role === 'COMMITTEE') where.assignedToId = req.user.id;

  const [items, totalCount] = await Promise.all([
    prisma.complaint.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: complaintInclude }),
    prisma.complaint.count({ where }),
  ]);

  return new ApiResponse(200, items, 'Complaints fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

// GET /complaints/:id
const getComplaint = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const complaint = await prisma.complaint.findUnique({ where: { id }, include: complaintInclude });
  if (!complaint) throw ApiError.notFound('Complaint not found');

  if (req.user.role === 'RESIDENT' && complaint.residentId !== req.user.id) {
    throw ApiError.forbidden('You can only view your own complaints');
  }
  if (req.user.role === 'COMMITTEE' && complaint.assignedToId !== req.user.id) {
    throw ApiError.forbidden('You can only view complaints assigned to you');
  }

  return new ApiResponse(200, complaint).send(res);
});

// PUT /complaints/:id/assign  (Admin)
const assignComplaint = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { assignedToId } = req.body;

  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) throw ApiError.notFound('Complaint not found');

  const committeeMember = await prisma.user.findFirst({ where: { id: assignedToId, role: 'COMMITTEE' } });
  if (!committeeMember) throw ApiError.badRequest('assignedToId must be a valid committee member');

  const updated = await prisma.complaint.update({
    where: { id },
    data: { assignedToId, status: 'ASSIGNED' },
    include: complaintInclude,
  });

  await req.audit('ASSIGNED_COMPLAINT', 'COMPLAINT');
  return new ApiResponse(200, updated, 'Complaint assigned successfully').send(res);
});

// PUT /complaints/:id/status  (Admin, or Committee member it's assigned to)
const updateComplaintStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;

  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) throw ApiError.notFound('Complaint not found');

  if (req.user.role === 'COMMITTEE' && complaint.assignedToId !== req.user.id) {
    throw ApiError.forbidden('You can only update complaints assigned to you');
  }

  const updated = await prisma.complaint.update({ where: { id }, data: { status }, include: complaintInclude });

  await req.audit(`COMPLAINT_STATUS_${status}`, 'COMPLAINT');
  return new ApiResponse(200, updated, 'Complaint status updated').send(res);
});

// DELETE /complaints/:id  (Admin)
const deleteComplaint = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const complaint = await prisma.complaint.findUnique({ where: { id }, include: { images: true } });
  if (!complaint) throw ApiError.notFound('Complaint not found');

  // Clean up image files from disk
  for (const img of complaint.images) {
    const filePath = path.join(process.cwd(), img.imagePath.replace(/^\//, ''));
    fs.unlink(filePath, () => {}); // best-effort, ignore errors
  }

  await prisma.complaint.delete({ where: { id } });
  await req.audit('DELETED_COMPLAINT', 'COMPLAINT');
  return new ApiResponse(200, null, 'Complaint deleted').send(res);
});

module.exports = {
  createComplaint,
  listComplaints,
  getComplaint,
  assignComplaint,
  updateComplaintStatus,
  deleteComplaint,
};
