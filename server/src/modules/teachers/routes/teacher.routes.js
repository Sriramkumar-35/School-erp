import { Router } from 'express';
import {
  createTeacher,
  getTeachers,
  getTeacherById,
  updateTeacher,
  updateStatus,
  toggleArchive,
  deleteTeacher,
  getStats,
  uploadPhoto,
  deletePhoto,
  uploadDocuments,
  deleteDocument
} from '../controllers/teacher.controller.js';
import {
  createTeacherSchema,
  updateTeacherSchema,
  updateTeacherStatusSchema,
  archiveTeacherSchema,
  teacherQuerySchema
} from '../validators/teacher.validator.js';
import { authenticate, authorize } from '../../../middleware/auth.js';
import validate from '../../../middleware/validate.js';
import {
  teacherUpload,
  avatarSingleUpload,
  documentsArrayUpload
} from '../../../middleware/upload.js';

const router = Router();

// All teacher management routes require authentication and admin role
router.use(authenticate);

// 1. Teacher dashboard stats
router.get('/stats', authorize('admin'), getStats);

// 2. List teachers (search, filters, sort, pagination)
router.get('/', authorize('admin'), validate(teacherQuerySchema, 'query'), getTeachers);

// 3. Create teacher (multipart avatar + documents)
router.post(
  '/',
  authorize('admin'),
  teacherUpload,
  validate(createTeacherSchema, 'body'),
  createTeacher
);

// 4. Get teacher by ID
router.get('/:id', authorize('admin'), getTeacherById);

// 5. Update teacher details / avatar / documents
router.put(
  '/:id',
  authorize('admin'),
  teacherUpload,
  validate(updateTeacherSchema, 'body'),
  updateTeacher
);

// 6. Quick status update (active, on-leave, inactive, resigned)
router.patch(
  '/:id/status',
  authorize('admin'),
  validate(updateTeacherStatusSchema, 'body'),
  updateStatus
);

// 7. Archive / Restore teacher
router.patch(
  '/:id/archive',
  authorize('admin'),
  validate(archiveTeacherSchema, 'body'),
  toggleArchive
);

// 8. Photo upload & delete
router.post('/:id/avatar', authorize('admin'), avatarSingleUpload, uploadPhoto);
router.delete('/:id/avatar', authorize('admin'), deletePhoto);

// 9. Document upload & delete
router.post('/:id/documents', authorize('admin'), documentsArrayUpload, uploadDocuments);
router.delete('/:id/documents/:docId', authorize('admin'), deleteDocument);

// 10. Delete teacher permanently (guarded: only if archived)
router.delete('/:id', authorize('admin'), deleteTeacher);

export default router;
