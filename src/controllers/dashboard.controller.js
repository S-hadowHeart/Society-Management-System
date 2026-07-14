const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');

// GET /dashboard  (response shape depends on req.user.role)
const getDashboard = asyncHandler(async (req, res) => {
  if (req.user.role === 'ADMIN') {
    const [
      totalResidents,
      pendingComplaints,
      openRequests,
      collectedPayments,
      pendingBills,
      committeeMembers,
      announcements,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'RESIDENT' } }),
      prisma.complaint.count({ where: { status: { in: ['PENDING', 'ASSIGNED', 'IN_PROGRESS'] } } }),
      prisma.serviceRequest.count({ where: { status: { in: ['PENDING', 'APPROVED'] } } }),
      prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'SUCCESS' } }),
      prisma.maintenanceBill.count({ where: { status: { in: ['UNPAID', 'OVERDUE'] } } }),
      prisma.user.count({ where: { role: 'COMMITTEE' } }),
      prisma.announcement.count(),
    ]);

    return new ApiResponse(200, {
      totalResidents,
      pendingComplaints,
      openRequests,
      collectedPayments: collectedPayments._sum.amount || 0,
      pendingBills,
      committeeMembers,
      announcements,
    }).send(res);
  }

  if (req.user.role === 'COMMITTEE') {
    const [assignedComplaints, pendingRequests] = await Promise.all([
      prisma.complaint.count({ where: { assignedToId: req.user.id, status: { not: 'CLOSED' } } }),
      prisma.serviceRequest.count({ where: { status: 'APPROVED' } }),
    ]);

    return new ApiResponse(200, { assignedComplaints, pendingRequests }).send(res);
  }

  // RESIDENT
  const [bills, complaints, announcements, requests] = await Promise.all([
    prisma.maintenanceBill.count({ where: { residentId: req.user.id, status: { in: ['UNPAID', 'OVERDUE'] } } }),
    prisma.complaint.count({ where: { residentId: req.user.id, status: { not: 'CLOSED' } } }),
    prisma.announcement.count(),
    prisma.serviceRequest.count({ where: { requestedById: req.user.id, status: { in: ['PENDING', 'APPROVED'] } } }),
  ]);

  return new ApiResponse(200, {
    pendingBills: bills,
    openComplaints: complaints,
    announcements,
    openRequests: requests,
  }).send(res);
});

module.exports = { getDashboard };
