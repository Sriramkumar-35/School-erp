import { Router } from 'express';
import validate from '../../../middleware/validate.js';
import {
  createExamTypeSchema,
  updateExamTypeSchema,
  examTypeQuerySchema
} from '../validators/gradingScale.validator.js';
import {
  createExamType,
  getExamTypes,
  getExamTypeById,
  updateExamType,
  archiveExamType,
  deleteExamType
} from '../controllers/examType.controller.js';

const router = Router();

router.get('/', validate(examTypeQuerySchema, 'query'), getExamTypes);
router.post('/', validate(createExamTypeSchema, 'body'), createExamType);
router.get('/:id', getExamTypeById);
router.patch('/:id', validate(updateExamTypeSchema, 'body'), updateExamType);
router.patch('/:id/archive', archiveExamType);
router.delete('/:id', deleteExamType);

export default router;
