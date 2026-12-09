import { z } from 'zod';

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required'),
  code: z.string().trim().min(1, 'Subject code is required'),
  type: z
    .enum(['core', 'elective', 'co-curricular'], {
      errorMap: () => ({ message: 'Type must be core, elective, or co-curricular' })
    })
    .optional()
    .default('core'),
  description: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active')
});

export const updateSubjectSchema = createSubjectSchema.partial();

export const updateSubjectStatusSchema = z.object({
  status: z.enum(['active', 'inactive'], {
    errorMap: () => ({ message: 'Status must be active or inactive' })
  })
});

export const subjectQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  search: z.string().trim().optional(),
  type: z.enum(['core', 'elective', 'co-curricular']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  sortBy: z.string().trim().optional().default('name'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc')
});
