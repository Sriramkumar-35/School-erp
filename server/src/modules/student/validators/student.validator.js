import { z } from 'zod';

// Helper for parsing dates
const datePreprocessor = (arg) => {
  if (typeof arg === 'string' || arg instanceof Date) {
    const d = new Date(arg);
    if (!isNaN(d.getTime())) return d;
  }
  return arg;
};

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const nullableObjectId = (label) =>
  z.preprocess(
    (val) => (val === '' ? null : val),
    z.string().regex(objectIdRegex, `Invalid ${label} ID`).nullable().optional()
  );

const baseStudentSchema = z.object({
  admissionNumber: z.string().trim().min(1, 'Admission number is required'),
  rollNumber: z.string().trim().optional().default(''),
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  dateOfBirth: z.preprocess(datePreprocessor, z.date({ invalid_type_error: 'Valid date of birth is required' })),
  gender: z.enum(['Male', 'Female', 'Other'], {
    errorMap: () => ({ message: 'Gender must be Male, Female, or Other' })
  }),
  bloodGroup: z.preprocess(
    (val) => (val === '' ? null : val),
    z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).nullable().optional()
  ),
  classRef: nullableObjectId('class'),
  sectionRef: nullableObjectId('section'),
  academicYearRef: nullableObjectId('academic year'),
  admissionDate: z.preprocess(datePreprocessor, z.date().optional()),
  status: z.enum(['active', 'inactive', 'transferred']).optional().default('active'),
  isArchived: z.boolean().optional().default(false),
  email: z.string().trim().email('Invalid email address').or(z.literal('')).optional().default(''),
  phone: z.string().trim().optional().default(''),
  address: z
    .object({
      street: z.string().trim().optional().default(''),
      city: z.string().trim().optional().default(''),
      state: z.string().trim().optional().default(''),
      postalCode: z.string().trim().optional().default('')
    })
    .optional()
    .default({}),
  guardian: z.object({
    fatherName: z.string().trim().optional().default(''),
    motherName: z.string().trim().optional().default(''),
    guardianName: z.string().trim().min(1, 'Guardian name is required'),
    relation: z.string().trim().min(1, 'Guardian relation is required'),
    phone: z.string().trim().min(1, 'Guardian phone number is required'),
    email: z.string().trim().email('Invalid email address').or(z.literal('')).optional().default(''),
    occupation: z.string().trim().optional().default('')
  }),
  emergencyContact: z
    .object({
      name: z.string().trim().optional().default(''),
      relation: z.string().trim().optional().default(''),
      phone: z.string().trim().optional().default('')
    })
    .optional()
    .default({})
});

export const createStudentSchema = baseStudentSchema.superRefine((data, ctx) => {
  if (!data.sectionRef) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Section reference is required',
      path: ['sectionRef']
    });
  }
});

export const updateStudentSchema = baseStudentSchema.partial();

export const updateStatusSchema = z.object({
  status: z.enum(['active', 'inactive', 'transferred'], {
    errorMap: () => ({ message: 'Status must be active, inactive, or transferred' })
  })
});

export const archiveStudentSchema = z.object({
  isArchived: z.boolean().optional() // if omitted, toggles state
});

export const studentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  search: z.string().trim().optional(),
  grade: z.string().trim().optional(),
  section: z.string().trim().optional(),
  classRef: z.string().regex(objectIdRegex, 'Invalid classRef ID').optional(),
  sectionRef: z.string().regex(objectIdRegex, 'Invalid sectionRef ID').optional(),
  academicYearRef: z.string().regex(objectIdRegex, 'Invalid academicYearRef ID').optional(),
  status: z.enum(['active', 'inactive', 'transferred']).optional(),
  isArchived: z.enum(['true', 'false']).optional().default('false'),
  sortBy: z.string().trim().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc')
});

export default {
  createStudentSchema,
  updateStudentSchema,
  updateStatusSchema,
  archiveStudentSchema,
  studentQuerySchema
};
