import { Router } from 'express';
import validate from '../../../middleware/validate.js';
import {
  createExamSchema,
  updateExamSchema,
  examQuerySchema,
  createExamSubjectSchema,
  updateExamSubjectSchema,
  reasonActionSchema,
  optionalReasonSchema
} from '../validators/exam.validator.js';
import {
  getExamDashboardStats,
  createExam,
  getExams,
  getExamById,
  updateExam,
  lockExamMarks,
  unlockExamMarks,
  archiveExam,
  deleteExam,
  getExamSubjects,
  addExamSubject,
  updateExamSubject,
  removeExamSubject
} from '../controllers/exam.controller.js';

const router = Router();

router.get('/stats', getExamDashboardStats);
router.get('/', validate(examQuerySchema, 'query'), getExams);
router.post('/', validate(createExamSchema, 'body'), createExam);
router.get('/:id', getExamById);
router.patch('/:id', validate(updateExamSchema, 'body'), updateExam);
router.patch('/:id/lock', validate(optionalReasonSchema, 'body'), lockExamMarks);
router.patch('/:id/unlock', validate(reasonActionSchema, 'body'), unlockExamMarks);
router.patch('/:id/archive', validate(optionalReasonSchema, 'body'), archiveExam);
router.delete('/:id', deleteExam);

// Exam Subject Schedules
router.get('/:id/subjects', getExamSubjects);
router.post('/:id/subjects', validate(createExamSubjectSchema, 'body'), addExamSubject);
router.patch('/:id/subjects/:examSubjectId', validate(updateExamSubjectSchema, 'body'), updateExamSubject);
router.delete('/:id/subjects/:examSubjectId', removeExamSubject);

export default router;
