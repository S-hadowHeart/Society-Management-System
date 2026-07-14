const { z } = require('zod');

const createServiceRequestSchema = z.object({
  type: z.string().min(2).max(100),
  description: z.string().max(2000).optional().nullable(),
});

const updateServiceRequestStatusSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED']),
});

const listServiceRequestQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED']).optional(),
});

module.exports = {
  createServiceRequestSchema,
  updateServiceRequestStatusSchema,
  listServiceRequestQuerySchema,
};
