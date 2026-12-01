import { z } from 'zod';

export const teacherFormSchema = z.object({
  // Personal
  employeeId: z.string().trim().min(1, 'Employee ID is required'),
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other'], {
    errorMap: () => ({ message: 'Please select a gender' })
  }),
  bloodGroup: z.string().optional(),

  // Professional
  designation: z.string().trim().min(1, 'Designation is required'),
  department: z.string().trim().min(1, 'Department is required'),
  qualification: z.string().trim().min(1, 'Qualification is required'),
  specialization: z.string().trim().optional(),
  experienceYears: z.coerce
    .number({ invalid_type_error: 'Must be a valid number' })
    .min(0, 'Experience cannot be negative')
    .default(0),
  joiningDate: z.string().optional(),
  employmentType: z.enum(['full-time', 'part-time', 'contract']).default('full-time'),

  // Subjects & Class Assignments (managed as arrays in form state, or comma-separated)
  subjects: z.array(z.string()).optional().default([]),
  classTeacherOf: z.string().trim().optional(),
  assignedClasses: z.array(z.string()).optional().default([]),

  // Contact & Address
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  phone: z.string().trim().min(6, 'Valid phone number is required'),
  address: z
    .object({
      street: z.string().trim().optional(),
      city: z.string().trim().optional(),
      state: z.string().trim().optional(),
      postalCode: z.string().trim().optional()
    })
    .optional(),

  // Emergency
  emergencyContact: z
    .object({
      name: z.string().trim().optional(),
      relation: z.string().trim().optional(),
      phone: z.string().trim().optional()
    })
    .optional(),

  status: z.enum(['active', 'on-leave', 'inactive', 'resigned']).default('active')
});

export default teacherFormSchema;
