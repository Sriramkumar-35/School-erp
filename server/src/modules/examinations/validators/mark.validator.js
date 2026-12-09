import { z } from 'zod';
import { RESULT_STATUSES } from '../constants/examination.constants.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdSchema = (label) => z.string().regex(objectIdRegex, `Invalid ${label} ID`);

export const markRosterQuerySchema = z.object({
  exam: objectIdSchema('exam'),
  examSubject: objectIdSchema('examSubject'),
  section: objectIdSchema('section').optional()
});

const singleMarkEntrySchema = z
  .object({
    student: objectIdSchema('student'),
    marksObtained: z.coerce.number().min(0, 'marksObtained cannot be negative').nullable().optional(),
    isAbsent: z.boolean().optional().default(false),
    isExempt: z.boolean().optional().default(false),
    remarks: z.string().trim().max(300).optional().default('')
  })
  .superRefine((entry, ctx) => {
    if (entry.isAbsent && entry.isExempt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['isExempt'],
        message: 'Student cannot be marked both absent and exempt for the same subject'
      });
    }
    if (!entry.isAbsent && !entry.isExempt && (entry.marksObtained === null || entry.marksObtained === undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['marksObtained'],
        message: 'marksObtained is required unless student is absent or exempt'
      });
    }
  });

export const bulkMarksSchema = z.object({
  exam: objectIdSchema('exam'),
  examSubject: objectIdSchema('examSubject'),
  section: objectIdSchema('section').optional(),
  reason: z.string().trim().max(300).optional().default(''),
  entries: z.array(singleMarkEntrySchema).min(1, 'At least one mark entry is required')
});

export const updateSingleMarkSchema = z
  .object({
    marksObtained: z.coerce.number().min(0, 'marksObtained cannot be negative').nullable().optional(),
    isAbsent: z.boolean().optional(),
    isExempt: z.boolean().optional(),
    remarks: z.string().trim().max(300).optional(),
    reason: z.string().trim().max(300).optional().default('')
  })
  .superRefine((entry, ctx) => {
    if (entry.isAbsent && entry.isExempt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['isExempt'],
        message: 'Student cannot be marked both absent and exempt'
      });
    }
  });

export const examResultsQuerySchema = z.object({
  section: objectIdSchema('section').optional(),
  resultStatus: z.enum(RESULT_STATUSES).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  sortBy: z.enum(['rank', 'percentage', 'totalObtained', 'studentName']).optional().default('rank'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc')
});

export const examReportQuerySchema = z.object({
  examId: objectIdSchema('examId'),
  sectionId: objectIdSchema('sectionId').optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10)
});

export const bulkReportCardsQuerySchema = z.object({
  sectionId: objectIdSchema('sectionId').optional()
});
