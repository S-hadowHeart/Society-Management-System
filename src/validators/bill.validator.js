const { z } = require('zod');

const createBillSchema = z.object({
  residentId: z.coerce.number().int().positive(),
  month: z.string().min(1).max(20), // e.g. "2026-07" or "July 2026"
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  dueDate: z.coerce.date(),
  penalty: z.coerce.number().min(0).optional().default(0),
});

const updateBillSchema = z.object({
  amount: z.coerce.number().positive().optional(),
  dueDate: z.coerce.date().optional(),
  penalty: z.coerce.number().min(0).optional(),
  status: z.enum(['UNPAID', 'PAID', 'OVERDUE']).optional(),
});

const listBillQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.enum(['UNPAID', 'PAID', 'OVERDUE']).optional(),
  month: z.string().optional(),
  residentId: z.string().optional(),
});

module.exports = { createBillSchema, updateBillSchema, listBillQuerySchema };
