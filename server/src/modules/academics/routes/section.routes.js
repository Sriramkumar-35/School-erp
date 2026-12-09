import { Router } from 'express';
import {
  createSection,
  getSections,
  getSectionById,
  updateSection,
  assignClassTeacher,
  updateSectionStatus,
  deleteSection
} from '../controllers/section.controller.js';
import {
  createSectionSchema,
  updateSectionSchema,
  assignClassTeacherSchema,
  updateSectionStatusSchema,
  sectionQuerySchema
} from '../validators/section.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(sectionQuerySchema, 'query'), getSections);
router.post('/', validate(createSectionSchema, 'body'), createSection);
router.get('/:id', getSectionById);
router.put('/:id', validate(updateSectionSchema, 'body'), updateSection);
router.patch('/:id/assign-class-teacher', validate(assignClassTeacherSchema, 'body'), assignClassTeacher);
router.patch('/:id/status', validate(updateSectionStatusSchema, 'body'), updateSectionStatus);
router.delete('/:id', deleteSection);

export default router;
