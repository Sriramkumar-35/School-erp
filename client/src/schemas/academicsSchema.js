import { z } from 'zod';

export const academicYearFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Academic year name is required (e.g. 2026-2027)'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    isCurrent: z.boolean().optional().default(false),
    status: z.enum(['upcoming', 'active', 'completed', 'archived']).default('active')
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'End date must be after start date',
    path: ['endDate']
  });

export const classFormSchema = z.object({
  name: z.string().trim().min(1, 'Class name is required (e.g. Grade 10)'),
  level: z.coerce
    .number({ invalid_type_error: 'Level must be a number' })
    .int('Level must be a whole number')
    .min(0, 'Level must be 0 or greater'),
  description: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive']).default('active')
});

export const sectionFormSchema = z.object({
  name: z.string().trim().min(1, 'Section name is required (e.g. A)'),
  class: z.string().min(1, 'Please select a class'),
  academicYear: z.string().min(1, 'Please select an academic year'),
  capacity: z.coerce
    .number({ invalid_type_error: 'Capacity must be a number' })
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .default(40),
  classTeacher: z.string().optional().default(''),
  roomNumber: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive']).default('active')
});

export const subjectFormSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required'),
  code: z.string().trim().min(1, 'Subject code is required (e.g. MATH-101)'),
  type: z.enum(['core', 'elective', 'co-curricular']).default('core'),
  description: z.string().trim().optional().default(''),
  status: z.enum(['active', 'inactive']).default('active')
});

export const allocationFormSchema = z.object({
  academicYear: z.string().min(1, 'Please select an academic year'),
  class: z.string().min(1, 'Please select a class'),
  section: z.string().min(1, 'Please select a section'),
  subject: z.string().min(1, 'Please select a subject'),
  teacher: z.string().min(1, 'Please select a teacher'),
  periodsPerWeek: z.coerce
    .number({ invalid_type_error: 'Periods per week must be a number' })
    .int('Must be a whole number')
    .min(1, 'At least 1 period per week')
    .max(40, 'Cannot exceed 40')
    .default(5),
  status: z.enum(['active', 'inactive']).default('active')
});

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const timetableFormSchema = z
  .object({
    academicYear: z.string().min(1, 'Please select an academic year'),
    section: z.string().min(1, 'Please select a section'),
    day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']),
    periodNumber: z.coerce
      .number({ invalid_type_error: 'Period number must be a number' })
      .int()
      .min(1, 'Min period is 1')
      .max(12, 'Max period is 12'),
    startTime: z.string().regex(timeRegex, 'Use HH:mm format (e.g. 09:00)'),
    endTime: z.string().regex(timeRegex, 'Use HH:mm format (e.g. 09:45)'),
    subject: z.string().min(1, 'Please select a subject'),
    teacher: z.string().min(1, 'Please select a teacher'),
    room: z.string().trim().optional().default('')
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime']
  });
