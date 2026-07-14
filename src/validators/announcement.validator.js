const { z } = require('zod');

const createAnnouncementSchema = z.object({
  title: z.string().min(2).max(150),
  description: z.string().min(1).max(5000),
});

const updateAnnouncementSchema = z.object({
  title: z.string().min(2).max(150).optional(),
  description: z.string().min(1).max(5000).optional(),
});

module.exports = { createAnnouncementSchema, updateAnnouncementSchema };
