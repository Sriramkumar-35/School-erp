import { z } from 'zod';

export const createClassSchema = z.object({
  name: z.string().trim().min(1, 'Class name is required'),
  level: z.coerce
    .number({ invalid_type_error: 'Level must be a number' })
    .int('Level must be an integer')
    .min(0, 'Level must be 0 or greater'),
  description: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active')
});

export const updateClassSchema = createClassSchema.partial();

export const updateClassStatusSchema = z.object({
  status: z.enum(['active', 'inactive'], {
    errorMap: () => ({ message: 'Status must be active or inactive' })
  })
});

export const classQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  search: z.string().trim().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  sortBy: z.string().trim().optional().default('level'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc')
});
