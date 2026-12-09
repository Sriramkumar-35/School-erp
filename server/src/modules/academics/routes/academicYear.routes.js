import { Router } from 'express';
import {
  createAcademicYear,
  getAcademicYears,
  getAcademicYearById,
  updateAcademicYear,
  setCurrentAcademicYear,
  updateAcademicYearStatus,
  deleteAcademicYear
} from '../controllers/academicYear.controller.js';
import {
  createAcademicYearSchema,
  updateAcademicYearSchema,
  updateAcademicYearStatusSchema,
  academicYearQuerySchema
} from '../validators/academicYear.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(academicYearQuerySchema, 'query'), getAcademicYears);
router.post('/', validate(createAcademicYearSchema, 'body'), createAcademicYear);
router.get('/:id', getAcademicYearById);
router.put('/:id', validate(updateAcademicYearSchema, 'body'), updateAcademicYear);
router.patch('/:id/set-current', setCurrentAcademicYear);
router.patch('/:id/status', validate(updateAcademicYearStatusSchema, 'body'), updateAcademicYearStatus);
router.delete('/:id', deleteAcademicYear);

export default router;
