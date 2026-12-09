import { Router } from 'express';
import {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  updateSubjectStatus,
  deleteSubject
} from '../controllers/subject.controller.js';
import {
  createSubjectSchema,
  updateSubjectSchema,
  updateSubjectStatusSchema,
  subjectQuerySchema
} from '../validators/subject.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(subjectQuerySchema, 'query'), getSubjects);
router.post('/', validate(createSubjectSchema, 'body'), createSubject);
router.get('/:id', getSubjectById);
router.put('/:id', validate(updateSubjectSchema, 'body'), updateSubject);
router.patch('/:id/status', validate(updateSubjectStatusSchema, 'body'), updateSubjectStatus);
router.delete('/:id', deleteSubject);

export default router;
