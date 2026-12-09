import { z } from 'zod';
import { EXAM_STATUSES, EXAM_SUBJECT_STATUSES } from '../constants/examination.constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const objectIdSchema = (label) => z.string().regex(objectIdRegex, `Invalid ${label} ID`);

export const createExamSchema = z
  .object({
    name: z.string().trim().min(2, 'Exam name is required').max(120),
    examType: objectIdSchema('examType'),
    academicYear: objectIdSchema('academicYear'),
    class: objectIdSchema('class'),
    gradingScale: objectIdSchema('gradingScale').optional(),
    startDate: z.string().trim().min(1, 'Start date is required'),
    endDate: z.string().trim().min(1, 'End date is required'),
    description: z.string().trim().max(400).optional().default(''),
    status: z.enum(['draft', 'scheduled', 'ongoing', 'completed']).optional().default('draft')
  })
  .superRefine((data, ctx) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    if (Number.isNaN(start.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['startDate'], message: 'Invalid startDate' });
    }
    if (Number.isNaN(end.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'Invalid endDate' });
    }
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end < start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'endDate must be on or after startDate'
      });
    }
  });

export const updateExamSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    examType: objectIdSchema('examType').optional(),
    academicYear: objectIdSchema('academicYear').optional(),
    class: objectIdSchema('class').optional(),
    gradingScale: objectIdSchema('gradingScale').optional(),
    startDate: z.string().trim().min(1).optional(),
    endDate: z.string().trim().min(1).optional(),
    description: z.string().trim().max(400).optional(),
    status: z.enum(EXAM_STATUSES).optional()
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate) {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end < start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['endDate'],
          message: 'endDate must be on or after startDate'
        });
      }
    }
  });

export const examQuerySchema = z.object({
  academicYear: objectIdSchema('academicYear').optional(),
  class: objectIdSchema('class').optional(),
  examType: objectIdSchema('examType').optional(),
  status: z.enum(EXAM_STATUSES).optional(),
  published: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional()
});

export const createExamSubjectSchema = z
  .object({
    subject: objectIdSchema('subject'),
    sections: z.array(objectIdSchema('section')).optional().default([]),
    examDate: z.string().trim().min(1, 'Exam date is required'),
    startTime: z.string().trim().regex(timeRegex, 'Start time must be in HH:mm format'),
    endTime: z.string().trim().regex(timeRegex, 'End time must be in HH:mm format'),
    maxMarks: z.coerce.number().positive('maxMarks must be greater than 0'),
    passMarks: z.coerce.number().min(0, 'passMarks cannot be negative'),
    room: z.string().trim().max(60).optional().default(''),
    status: z.enum(EXAM_SUBJECT_STATUSES).optional().default('scheduled')
  })
  .superRefine((data, ctx) => {
    if (data.passMarks > data.maxMarks) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['passMarks'],
        message: 'passMarks cannot exceed maxMarks'
      });
    }
    if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'endTime must be after startTime'
      });
    }
  });

export const updateExamSubjectSchema = z
  .object({
    sections: z.array(objectIdSchema('section')).optional(),
    examDate: z.string().trim().min(1).optional(),
    startTime: z.string().trim().regex(timeRegex, 'Start time must be in HH:mm format').optional(),
    endTime: z.string().trim().regex(timeRegex, 'End time must be in HH:mm format').optional(),
    maxMarks: z.coerce.number().positive('maxMarks must be greater than 0').optional(),
    passMarks: z.coerce.number().min(0, 'passMarks cannot be negative').optional(),
    room: z.string().trim().max(60).optional(),
    status: z.enum(EXAM_SUBJECT_STATUSES).optional()
  })
  .superRefine((data, ctx) => {
    if (data.maxMarks !== undefined && data.passMarks !== undefined && data.passMarks > data.maxMarks) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['passMarks'],
        message: 'passMarks cannot exceed maxMarks'
      });
    }
    if (data.startTime && data.endTime && data.endTime <= data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'endTime must be after startTime'
      });
    }
  });

export const reasonActionSchema = z.object({
  reason: z.string().trim().min(5, 'A reason of at least 5 characters is required').max(300),
  unlockMarks: z.boolean().optional().default(false)
});

export const optionalReasonSchema = z.object({
  reason: z.string().trim().max(300).optional().default('')
});

export const publishOptionsSchema = z.object({
  enableGraceMarks: z.boolean().optional(),
  reason: z.string().trim().max(300).optional().default('')
});
