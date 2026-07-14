const { z } = require('zod');
const { passwordSchema } = require('./auth.validator');

const phoneRegex = /^[0-9]{10}$/;

const createCommitteeSchema = z.object({
  email: z.string().email(),
  password: passwordSchema,
  name: z.string().min(2).max(100),
  phone: z.string().regex(phoneRegex, 'Phone must be exactly 10 digits'),
  designation: z.string().max(100).optional().nullable(),
  canPublishAnnouncement: z.boolean().optional().default(false),
});

const updateCommitteeSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().regex(phoneRegex, 'Phone must be exactly 10 digits').optional(),
  designation: z.string().max(100).optional().nullable(),
  canPublishAnnouncement: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

module.exports = { createCommitteeSchema, updateCommitteeSchema };
