import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdField = (label) => z.string().regex(objectIdRegex, `Invalid ${label} ID`);

export const createAllocationSchema = z.object({
  class: objectIdField('class'),
  section: objectIdField('section'),
  subject: objectIdField('subject'),
  teacher: objectIdField('teacher'),
  academicYear: objectIdField('academic year'),
  periodsPerWeek: z.coerce
    .number({ invalid_type_error: 'Periods per week must be a number' })
    .int()
    .min(1, 'Must be at least 1 period per week')
    .max(40, 'Cannot exceed 40 periods per week')
    .optional()
    .default(5),
  status: z.enum(['active', 'inactive']).optional().default('active')
});

export const updateAllocationSchema = createAllocationSchema.partial();

export const allocationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  academicYear: z.string().regex(objectIdRegex, 'Invalid academicYear ID').optional(),
  class: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  section: z.string().regex(objectIdRegex, 'Invalid section ID').optional(),
  subject: z.string().regex(objectIdRegex, 'Invalid subject ID').optional(),
  teacher: z.string().regex(objectIdRegex, 'Invalid teacher ID').optional(),
  status: z.enum(['active', 'inactive']).optional(),
  sortBy: z.string().trim().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc')
});
