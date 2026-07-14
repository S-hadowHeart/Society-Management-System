const prisma = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const { getPagination, buildMeta } = require('../utils/pagination');

// GET /audit-logs  (Admin only)
const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = getPagination(req.query);
  const { module, userId } = req.query;

  const where = {
    ...(module ? { module } : {}),
    ...(userId ? { userId: Number(userId) } : {}),
  };

  const [items, totalCount] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, email: true, role: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return new ApiResponse(200, items, 'Audit logs fetched', buildMeta({ page, limit }, totalCount)).send(res);
});

module.exports = { listAuditLogs };
