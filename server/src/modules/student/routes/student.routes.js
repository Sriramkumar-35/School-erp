import { Router } from 'express';
import {
  createStudent,
  getStudents,
  getStudentById,
  updateStudent,
  updateStatus,
  toggleArchive,
  deleteStudent,
  getStats
} from '../controllers/student.controller.js';
import {
  createStudentSchema,
  updateStudentSchema,
  updateStatusSchema,
  archiveStudentSchema,
  studentQuerySchema
} from '../validators/student.validator.js';
import { authenticate, authorize } from '../../../middleware/auth.js';
import validate from '../../../middleware/validate.js';
import { studentUpload } from '../../../middleware/upload.js';

const router = Router();

// Protect all student routes: must be authenticated and have 'admin' role (or future 'teacher')
router.use(authenticate);

// 1. Dashboard summary stats (placed before /:id so it's not captured as a parameter)
router.get('/stats', authorize('admin'), getStats);

// 2. List all students (with query search, filter, pagination)
router.get('/', authorize('admin'), validate(studentQuerySchema, 'query'), getStudents);

// 3. Create student (supports multipart file uploads: avatar & documents)
router.post(
  '/',
  authorize('admin'),
  studentUpload,
  validate(createStudentSchema, 'body'),
  createStudent
);

// 4. Get single student by ID
router.get('/:id', authorize('admin'), getStudentById);

// 5. Update student info (with optional new avatar or document uploads)
router.put(
  '/:id',
  authorize('admin'),
  studentUpload,
  validate(updateStudentSchema, 'body'),
  updateStudent
);

// 6. Quick status update (active, inactive, transferred)
router.patch(
  '/:id/status',
  authorize('admin'),
  validate(updateStatusSchema, 'body'),
  updateStatus
);

// 7. Archive / Restore student
router.patch(
  '/:id/archive',
  authorize('admin'),
  validate(archiveStudentSchema, 'body'),
  toggleArchive
);

// 8. Delete student permanently (Guarded: ONLY if already archived)
router.delete('/:id', authorize('admin'), deleteStudent);

export default router;
