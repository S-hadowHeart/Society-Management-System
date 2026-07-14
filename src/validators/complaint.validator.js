const { z } = require('zod');

const createComplaintSchema = z.object({
  title: z.string().min(2).max(150),
  description: z.string().min(1).max(3000),
  category: z.string().min(1).max(100),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
});

const assignComplaintSchema = z.object({
  assignedToId: z.coerce.number().int().positive(),
});

const updateComplaintStatusSchema = z.object({
  status: z.enum(['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
});

const listComplaintQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.enum(['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  search: z.string().optional(),
});

module.exports = {
  createComplaintSchema,
  assignComplaintSchema,
  updateComplaintStatusSchema,
  listComplaintQuerySchema,
};
