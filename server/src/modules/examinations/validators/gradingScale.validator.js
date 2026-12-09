import { z } from 'zod';
import {
  EXAM_SCALE_STATUSES,
  EXAM_TYPE_STATUSES,
  validateGradingBands
} from '../constants/examination.constants.js';

const gradingBandSchema = z.object({
  minPercent: z.coerce.number().min(0, 'minPercent cannot be below 0').max(100, 'minPercent cannot exceed 100'),
  maxPercent: z.coerce.number().min(0, 'maxPercent cannot be below 0').max(100, 'maxPercent cannot exceed 100'),
  grade: z.string().trim().min(1, 'Grade label is required').max(10),
  gradePoint: z.coerce.number().min(0, 'Grade point cannot be negative').max(100).optional().default(0),
  remark: z.string().trim().max(120).optional().default('')
});

export const createGradingScaleSchema = z
  .object({
    name: z.string().trim().min(2, 'Grading scale name is required').max(100),
    description: z.string().trim().max(300).optional().default(''),
    bands: z.array(gradingBandSchema).min(1, 'At least one grading band is required'),
    isDefault: z.boolean().optional().default(false),
    status: z.enum(EXAM_SCALE_STATUSES).optional().default('active')
  })
  .superRefine((data, ctx) => {
    const err = validateGradingBands(data.bands);
    if (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['bands'],
        message: err
      });
    }
  });

export const updateGradingScaleSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(300).optional(),
    bands: z.array(gradingBandSchema).min(1).optional(),
    isDefault: z.boolean().optional(),
    status: z.enum(EXAM_SCALE_STATUSES).optional()
  })
  .superRefine((data, ctx) => {
    if (data.bands) {
      const err = validateGradingBands(data.bands);
      if (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bands'],
          message: err
        });
      }
    }
  });

export const gradingScaleQuerySchema = z.object({
  status: z.enum(EXAM_SCALE_STATUSES).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
});

export const createExamTypeSchema = z.object({
  name: z.string().trim().min(2, 'Exam type name is required').max(80),
  code: z.string().trim().max(20).optional().default(''),
  weightage: z.coerce.number().min(0).max(100).nullable().optional().default(null),
  description: z.string().trim().max(300).optional().default(''),
  status: z.enum(EXAM_TYPE_STATUSES).optional().default('active')
});

export const updateExamTypeSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  code: z.string().trim().max(20).optional(),
  weightage: z.coerce.number().min(0).max(100).nullable().optional(),
  description: z.string().trim().max(300).optional(),
  status: z.enum(EXAM_TYPE_STATUSES).optional()
});

export const examTypeQuerySchema = z.object({
  status: z.enum(EXAM_TYPE_STATUSES).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
});
