import { z } from 'zod';
import {
  STUDENT_ATTENDANCE_STATUSES,
  TEACHER_ATTENDANCE_STATUSES,
  HOLIDAY_TYPES,
  NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES
} from '../constants/attendance.constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const objectIdSchema = (label) => z.string().regex(objectIdRegex, `Invalid ${label} ID`);

const optionalTime = z
  .string()
  .trim()
  .refine((v) => v === '' || timeRegex.test(v), 'Time must be in HH:mm format')
  .optional()
  .default('');

const nonEmptyDate = z.string().trim().min(1, 'Date is required');

// Student Attendance Validators
export const studentRosterQuerySchema = z.object({
  section: objectIdSchema('section'),
  date: z.string().trim().optional()
});

export const createStudentAttendanceSchema = z.object({
  student: objectIdSchema('student'),
  section: objectIdSchema('section').optional(),
  date: nonEmptyDate,
  status: z.enum(STUDENT_ATTENDANCE_STATUSES),
  remarks: z.string().trim().max(300).optional().default('')
});

export const bulkStudentAttendanceSchema = z
  .object({
    section: objectIdSchema('section'),
    date: nonEmptyDate,
    markAllPresent: z.boolean().optional().default(false),
    reason: z.string().trim().max(300).optional().default(''),
    entries: z
      .array(
        z.object({
          student: objectIdSchema('student'),
          status: z.enum(STUDENT_ATTENDANCE_STATUSES),
          remarks: z.string().trim().max(300).optional().default('')
        })
      )
      .optional()
      .default([])
  })
  .superRefine((data, ctx) => {
    if (!data.markAllPresent && data.entries.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide at least one student entry or enable markAllPresent.',
        path: ['entries']
      });
    }
  });

export const updateStudentAttendanceSchema = z.object({
  status: z.enum(STUDENT_ATTENDANCE_STATUSES),
  remarks: z.string().trim().max(300).optional(),
  reason: z.string().trim().max(300).optional().default('')
});

export const studentAttendanceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  section: objectIdSchema('section').optional(),
  class: objectIdSchema('class').optional(),
  academicYear: objectIdSchema('academicYear').optional(),
  student: objectIdSchema('student').optional(),
  status: z.enum(STUDENT_ATTENDANCE_STATUSES).optional(),
  date: z.string().trim().optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional()
});

export const studentSummaryQuerySchema = z.object({
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  academicYear: objectIdSchema('academicYear').optional()
});

// Teacher Attendance Validators
export const teacherRosterQuerySchema = z.object({
  date: z.string().trim().optional(),
  department: z.string().trim().optional()
});

export const createTeacherAttendanceSchema = z.object({
  teacher: objectIdSchema('teacher'),
  date: nonEmptyDate,
  status: z.enum(TEACHER_ATTENDANCE_STATUSES),
  checkInTime: optionalTime,
  checkOutTime: optionalTime,
  remarks: z.string().trim().max(300).optional().default('')
});

export const bulkTeacherAttendanceSchema = z
  .object({
    date: nonEmptyDate,
    markAllPresent: z.boolean().optional().default(false),
    department: z.string().trim().optional(),
    reason: z.string().trim().max(300).optional().default(''),
    entries: z
      .array(
        z.object({
          teacher: objectIdSchema('teacher'),
          status: z.enum(TEACHER_ATTENDANCE_STATUSES),
          checkInTime: optionalTime,
          checkOutTime: optionalTime,
          remarks: z.string().trim().max(300).optional().default('')
        })
      )
      .optional()
      .default([])
  })
  .superRefine((data, ctx) => {
    if (!data.markAllPresent && data.entries.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide at least one teacher entry or enable markAllPresent.',
        path: ['entries']
      });
    }
  });

export const updateTeacherAttendanceSchema = z.object({
  status: z.enum(TEACHER_ATTENDANCE_STATUSES),
  checkInTime: optionalTime,
  checkOutTime: optionalTime,
  remarks: z.string().trim().max(300).optional(),
  reason: z.string().trim().max(300).optional().default('')
});

export const teacherAttendanceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  teacher: objectIdSchema('teacher').optional(),
  department: z.string().trim().optional(),
  status: z.enum(TEACHER_ATTENDANCE_STATUSES).optional(),
  date: z.string().trim().optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional()
});

export const teacherSummaryQuerySchema = z.object({
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional()
});

// Holiday Validators
export const createHolidaySchema = z.object({
  date: nonEmptyDate,
  name: z.string().trim().min(1, 'Holiday name is required').max(120),
  type: z.enum(HOLIDAY_TYPES).optional().default('school'),
  isWorkingDay: z.boolean().optional().default(false),
  academicYear: z.preprocess(
    (v) => (v === '' ? null : v),
    objectIdSchema('academicYear').nullable().optional()
  ),
  remarks: z.string().trim().max(300).optional().default('')
});

export const holidayQuerySchema = z.object({
  academicYear: objectIdSchema('academicYear').optional(),
  type: z.enum(HOLIDAY_TYPES).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50)
});

// Report Validators
export const dailyReportQuerySchema = z.object({
  date: z.string().trim().optional(),
  class: objectIdSchema('class').optional(),
  section: objectIdSchema('section').optional(),
  academicYear: objectIdSchema('academicYear').optional()
});

export const monthlyReportQuerySchema = z.object({
  section: objectIdSchema('section'),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100)
});

export const studentPercentageReportQuerySchema = z.object({
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  section: objectIdSchema('section').optional(),
  class: objectIdSchema('class').optional(),
  academicYear: objectIdSchema('academicYear').optional()
});

export const lowAttendanceReportQuerySchema = z.object({
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  section: objectIdSchema('section').optional(),
  class: objectIdSchema('class').optional(),
  academicYear: objectIdSchema('academicYear').optional(),
  threshold: z.coerce.number().min(1).max(100).optional().default(75)
});

export const teacherReportQuerySchema = z.object({
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  department: z.string().trim().optional()
});

// Notification Validators
export const notificationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  status: z.enum(NOTIFICATION_STATUSES).optional(),
  channel: z.enum(NOTIFICATION_CHANNELS).optional(),
  type: z.enum(NOTIFICATION_TYPES).optional(),
  student: objectIdSchema('student').optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional()
});
