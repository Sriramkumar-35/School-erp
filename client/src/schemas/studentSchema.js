import { z } from 'zod';

export const studentFormSchema = z.object({
  // Personal
  admissionNumber: z.string().trim().min(1, 'Admission number is required'),
  rollNumber: z.string().trim().optional(),
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other'], {
    errorMap: () => ({ message: 'Please select a gender' })
  }),
  bloodGroup: z.string().optional(),

  // Academic References
  academicYearRef: z.string().min(1, 'Academic year is required'),
  classRef: z.string().min(1, 'Class / Grade is required'),
  sectionRef: z.string().min(1, 'Section is required'),
  admissionDate: z.string().optional(),
  status: z.enum(['active', 'inactive', 'transferred']).default('active'),

  // Guardian
  guardian: z.object({
    guardianName: z.string().trim().min(1, 'Guardian name is required'),
    relation: z.string().trim().min(1, 'Relation is required'),
    phone: z.string().trim().min(6, 'Valid guardian phone is required'),
    email: z.string().trim().email('Invalid email').or(z.literal('')).optional(),
    occupation: z.string().trim().optional(),
    fatherName: z.string().trim().optional(),
    motherName: z.string().trim().optional()
  }),

  // Contact
  email: z.string().trim().email('Invalid email').or(z.literal('')).optional(),
  phone: z.string().trim().optional(),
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
    .optional()
});

export default studentFormSchema;
