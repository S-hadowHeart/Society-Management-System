const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');

// GET /reports/monthly-collection
const monthlyCollection = asyncHandler(async (req, res) => {
  const rows = await prisma.$queryRaw`
    SELECT
      TO_CHAR("paymentDate", 'YYYY-MM') AS month,
      SUM(amount)::float AS total_collected,
      COUNT(*)::int AS payment_count
    FROM payments
    WHERE status = 'SUCCESS'
    GROUP BY TO_CHAR("paymentDate", 'YYYY-MM')
    ORDER BY month DESC
  `;
  return new ApiResponse(200, rows).send(res);
});

// GET /reports/pending-bills
const pendingBillsReport = asyncHandler(async (req, res) => {
  const bills = await prisma.maintenanceBill.findMany({
    where: { status: { in: ['UNPAID', 'OVERDUE'] } },
    include: {
      resident: { select: { email: true, resident: { select: { name: true, flatNumber: true, building: true } } } },
    },
    orderBy: { dueDate: 'asc' },
  });

  const totalOutstanding = bills.reduce((sum, b) => sum + Number(b.amount) + Number(b.penalty), 0);

  return new ApiResponse(200, { totalOutstanding, count: bills.length, bills }).send(res);
});

// GET /reports/resolved-complaints
const resolvedComplaintsReport = asyncHandler(async (req, res) => {
  const [resolved, closed, byCategory] = await Promise.all([
    prisma.complaint.count({ where: { status: 'RESOLVED' } }),
    prisma.complaint.count({ where: { status: 'CLOSED' } }),
    prisma.complaint.groupBy({ by: ['category'], _count: { _all: true } }),
  ]);

  return new ApiResponse(200, { resolved, closed, byCategory }).send(res);
});

// GET /reports/active-residents
const activeResidentsReport = asyncHandler(async (req, res) => {
  const [active, inactive, byBuilding] = await Promise.all([
    prisma.user.count({ where: { role: 'RESIDENT', isActive: true } }),
    prisma.user.count({ where: { role: 'RESIDENT', isActive: false } }),
    prisma.resident.groupBy({ by: ['building'], _count: { _all: true } }),
  ]);

  return new ApiResponse(200, { active, inactive, byBuilding }).send(res);
});

// GET /reports/complaint-statistics
const complaintStatistics = asyncHandler(async (req, res) => {
  const [byStatus, byPriority] = await Promise.all([
    prisma.complaint.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.complaint.groupBy({ by: ['priority'], _count: { _all: true } }),
  ]);

  return new ApiResponse(200, { byStatus, byPriority }).send(res);
});

module.exports = {
  monthlyCollection,
  pendingBillsReport,
  resolvedComplaintsReport,
  activeResidentsReport,
  complaintStatistics,
};
