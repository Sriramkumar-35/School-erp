import { z } from 'zod';

const datePreprocessor = (arg) => {
  if (arg === '' || arg === null || arg === undefined) return undefined;
  if (typeof arg === 'string' || arg instanceof Date) {
    const d = new Date(arg);
    if (!isNaN(d.getTime())) return d;
  }
  return arg;
};

const nullableBloodGroup = z.preprocess(
  (val) => (val === '' ? null : val),
  z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).nullable().optional()
);

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const optionalObjectId = z.preprocess(
  (val) => (val === '' ? null : val),
  z.string().regex(objectIdRegex, 'Invalid userId format').nullable().optional()
);
const nullableRefId = (label) =>
  z.preprocess(
    (val) => (val === '' ? null : val),
    z.string().regex(objectIdRegex, `Invalid ${label} ID`).nullable().optional()
  );
const refIdArrayPreprocessor = (val) => {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    return trimmed.split(',').map((v) => v.trim()).filter(Boolean);
  }
  return undefined;
};

export const createTeacherSchema = z.object({
  employeeId: z.string().trim().min(1, 'Employee ID is required'),
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  dateOfBirth: z.preprocess(
    datePreprocessor,
    z.date({ required_error: 'Date of birth is required', invalid_type_error: 'Valid date of birth is required' })
  ),
  gender: z.enum(['Male', 'Female', 'Other'], {
    errorMap: () => ({ message: 'Gender must be Male, Female, or Other' })
  }),
  bloodGroup: nullableBloodGroup,

  // Professional
  designation: z.string().trim().min(1, 'Designation is required'),
  department: z.string().trim().min(1, 'Department is required'),
  qualification: z.string().trim().min(1, 'Qualification is required'),
  specialization: z.string().trim().optional().default(''),
  experienceYears: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? 0 : Number(val)),
    z.number({ invalid_type_error: 'Experience years must be a number' }).min(0, 'Experience years cannot be negative').default(0)
  ),
  joiningDate: z.preprocess(datePreprocessor, z.date().optional()),
  employmentType: z
    .enum(['full-time', 'part-time', 'contract'], {
      errorMap: () => ({ message: 'Employment type must be full-time, part-time, or contract' })
    })
    .optional()
    .default('full-time'),

  // Normalized Academic References
  subjectRefs: z.preprocess(
    refIdArrayPreprocessor,
    z.array(z.string().regex(objectIdRegex, 'Invalid subjectRef ID')).optional()
  ),
  classTeacherSectionRef: nullableRefId('classTeacherSectionRef'),
  assignedSectionRefs: z.preprocess(
    refIdArrayPreprocessor,
    z.array(z.string().regex(objectIdRegex, 'Invalid assignedSectionRef ID')).optional()
  ),

  // Contact
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  phone: z.string().trim().min(6, 'Valid phone number is required'),
  address: z
    .object({
      street: z.string().trim().optional().default(''),
      city: z.string().trim().optional().default(''),
      state: z.string().trim().optional().default(''),
      postalCode: z.string().trim().optional().default('')
    })
    .optional()
    .default({}),

  // Emergency Contact
  emergencyContact: z
    .object({
      name: z.string().trim().optional().default(''),
      relation: z.string().trim().optional().default(''),
      phone: z.string().trim().optional().default('')
    })
    .optional()
    .default({}),

  status: z.enum(['active', 'on-leave', 'inactive', 'resigned']).optional().default('active'),
  isArchived: z.boolean().optional().default(false),
  userId: optionalObjectId
});

export const updateTeacherSchema = createTeacherSchema.partial();

export const updateTeacherStatusSchema = z.object({
  status: z.enum(['active', 'on-leave', 'inactive', 'resigned'], {
    errorMap: () => ({ message: 'Status must be active, on-leave, inactive, or resigned' })
  })
});

export const archiveTeacherSchema = z.object({
  isArchived: z.boolean().optional()
});

export const teacherQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  search: z.string().trim().optional(),
  department: z.string().trim().optional(),
  designation: z.string().trim().optional(),
  employmentType: z.enum(['full-time', 'part-time', 'contract']).optional(),
  subject: z.string().trim().optional(),
  subjectRef: z.string().regex(objectIdRegex, 'Invalid subjectRef ID').optional(),
  status: z.enum(['active', 'on-leave', 'inactive', 'resigned']).optional(),
  isArchived: z.enum(['true', 'false']).optional().default('false'),
  sortBy: z.string().trim().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc')
});

export default {
  createTeacherSchema,
  updateTeacherSchema,
  updateTeacherStatusSchema,
  archiveTeacherSchema,
  teacherQuerySchema
};
