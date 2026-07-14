const { z } = require('zod');
const { passwordSchema } = require('./auth.validator');

const phoneRegex = /^[0-9]{10}$/;

const createResidentSchema = z.object({
  email: z.string().email(),
  password: passwordSchema,
  name: z.string().min(2).max(100),
  phone: z.string().regex(phoneRegex, 'Phone must be exactly 10 digits'),
  flatNumber: z.string().min(1).max(20),
  building: z.string().min(1).max(50),
  familyMembers: z.coerce.number().int().min(1).default(1),
  occupation: z.string().max(100).optional().nullable(),
  photo: z.string().optional().nullable(),
});

const updateResidentSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().regex(phoneRegex, 'Phone must be exactly 10 digits').optional(),
  flatNumber: z.string().min(1).max(20).optional(),
  building: z.string().min(1).max(50).optional(),
  familyMembers: z.coerce.number().int().min(1).optional(),
  occupation: z.string().max(100).optional().nullable(),
  photo: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

const listResidentQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  search: z.string().optional(),
  building: z.string().optional(),
});

const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'id must be numeric'),
});

module.exports = {
  createResidentSchema,
  updateResidentSchema,
  listResidentQuerySchema,
  idParamSchema,
};
