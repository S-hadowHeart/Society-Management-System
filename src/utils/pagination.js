/**
 * Parses page/limit query params into Prisma skip/take,
 * and builds a consistent meta object for list responses.
 */
function getPagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip, take: limit };
}

function buildMeta({ page, limit }, totalCount) {
  return {
    page,
    limit,
    totalCount,
    totalPages: Math.ceil(totalCount / limit) || 1,
  };
}

module.exports = { getPagination, buildMeta };
