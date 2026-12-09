import { z } from 'zod';

const datePreprocessor = (arg) => {
  if (arg === '' || arg === null || arg === undefined) return undefined;
  if (typeof arg === 'string' || arg instanceof Date) {
    const d = new Date(arg);
    if (!isNaN(d.getTime())) return d;
  }
  return arg;
};

const baseAcademicYearSchema = z.object({
  name: z.string().trim().min(1, 'Academic year name is required (e.g. 2026-2027)'),
  startDate: z.preprocess(
    datePreprocessor,
    z.date({ required_error: 'Start date is required', invalid_type_error: 'Valid start date is required' })
  ),
  endDate: z.preprocess(
    datePreprocessor,
    z.date({ required_error: 'End date is required', invalid_type_error: 'Valid end date is required' })
  ),
  isCurrent: z.boolean().optional().default(false),
  status: z.enum(['upcoming', 'active', 'completed', 'archived']).optional().default('active')
});

export const createAcademicYearSchema = baseAcademicYearSchema.refine(
  (data) => data.endDate > data.startDate,
  { message: 'End date must be after start date', path: ['endDate'] }
);

export const updateAcademicYearSchema = baseAcademicYearSchema.partial().refine(
  (data) => {
    if (data.startDate && data.endDate) {
      return data.endDate > data.startDate;
    }
    return true;
  },
  { message: 'End date must be after start date', path: ['endDate'] }
);

export const updateAcademicYearStatusSchema = z.object({
  status: z.enum(['upcoming', 'active', 'completed', 'archived'], {
    errorMap: () => ({ message: 'Status must be upcoming, active, completed, or archived' })
  })
});

export const academicYearQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  search: z.string().trim().optional(),
  status: z.enum(['upcoming', 'active', 'completed', 'archived']).optional(),
  sortBy: z.string().trim().optional().default('startDate'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc')
});
