import { Router } from 'express';
import {
  createClass,
  getClasses,
  getClassById,
  updateClass,
  updateClassStatus,
  deleteClass
} from '../controllers/class.controller.js';
import {
  createClassSchema,
  updateClassSchema,
  updateClassStatusSchema,
  classQuerySchema
} from '../validators/class.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(classQuerySchema, 'query'), getClasses);
router.post('/', validate(createClassSchema, 'body'), createClass);
router.get('/:id', getClassById);
router.put('/:id', validate(updateClassSchema, 'body'), updateClass);
router.patch('/:id/status', validate(updateClassStatusSchema, 'body'), updateClassStatus);
router.delete('/:id', deleteClass);

export default router;
