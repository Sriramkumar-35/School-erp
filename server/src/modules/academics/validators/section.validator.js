import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdField = (label) => z.string().regex(objectIdRegex, `Invalid ${label} ID`);
const nullableObjectIdField = (label) =>
  z.preprocess(
    (val) => (val === '' ? null : val),
    z.string().regex(objectIdRegex, `Invalid ${label} ID`).nullable().optional()
  );

export const createSectionSchema = z.object({
  name: z.string().trim().min(1, 'Section name is required'),
  class: objectIdField('class'),
  academicYear: objectIdField('academic year'),
  capacity: z.coerce
    .number({ invalid_type_error: 'Capacity must be a number' })
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .optional()
    .default(40),
  classTeacher: nullableObjectIdField('class teacher'),
  roomNumber: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active')
});

export const updateSectionSchema = createSectionSchema.partial();

export const assignClassTeacherSchema = z.object({
  classTeacher: nullableObjectIdField('class teacher')
});

export const updateSectionStatusSchema = z.object({
  status: z.enum(['active', 'inactive'], {
    errorMap: () => ({ message: 'Status must be active or inactive' })
  })
});

export const sectionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  search: z.string().trim().optional(),
  class: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  academicYear: z.string().regex(objectIdRegex, 'Invalid academicYear ID').optional(),
  status: z.enum(['active', 'inactive']).optional(),
  sortBy: z.string().trim().optional().default('name'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc')
});
