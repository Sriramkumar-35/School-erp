import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdField = (label) => z.string().regex(objectIdRegex, `Invalid ${label} ID`);
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const baseTimetableSchema = z.object({
  section: objectIdField('section'),
  class: objectIdField('class').optional(),
  academicYear: objectIdField('academic year'),
  day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], {
    errorMap: () => ({ message: 'Day must be Monday through Saturday' })
  }),
  periodNumber: z.coerce
    .number({ invalid_type_error: 'Period number must be a number' })
    .int('Period number must be an integer')
    .min(1, 'Period number must be at least 1')
    .max(12, 'Period number cannot exceed 12'),
  startTime: z.string().trim().regex(timeRegex, 'Start time must be in HH:mm format (e.g. 09:00)'),
  endTime: z.string().trim().regex(timeRegex, 'End time must be in HH:mm format (e.g. 09:45)'),
  subject: objectIdField('subject'),
  teacher: objectIdField('teacher'),
  room: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active')
});

export const createTimetableSchema = baseTimetableSchema.refine(
  (data) => data.endTime > data.startTime,
  { message: 'End time must be after start time', path: ['endTime'] }
);

export const updateTimetableSchema = baseTimetableSchema.partial().refine(
  (data) => {
    if (data.startTime && data.endTime) {
      return data.endTime > data.startTime;
    }
    return true;
  },
  { message: 'End time must be after start time', path: ['endTime'] }
);

export const timetableQuerySchema = z.object({
  academicYear: z.string().regex(objectIdRegex, 'Invalid academicYear ID').optional(),
  class: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  section: z.string().regex(objectIdRegex, 'Invalid section ID').optional(),
  teacher: z.string().regex(objectIdRegex, 'Invalid teacher ID').optional(),
  day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']).optional(),
  status: z.enum(['active', 'inactive']).optional()
});
