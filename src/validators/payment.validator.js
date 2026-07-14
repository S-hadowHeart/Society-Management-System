const { z } = require('zod');

const createPaymentSchema = z.object({
  billId: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  paymentMode: z.enum(['CASH', 'UPI', 'CARD', 'NET_BANKING', 'CHEQUE']),
  transactionId: z.string().max(100).optional().nullable(),
  paymentDate: z.coerce.date().optional(),
  status: z.enum(['SUCCESS', 'PENDING', 'FAILED']).optional().default('SUCCESS'),
});

const listPaymentQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  residentId: z.string().optional(),
  status: z.enum(['SUCCESS', 'PENDING', 'FAILED']).optional(),
});

module.exports = { createPaymentSchema, listPaymentQuerySchema };
