import { Router } from 'express';
import validate from '../../../middleware/validate.js';
import {
  createGradingScaleSchema,
  updateGradingScaleSchema,
  gradingScaleQuerySchema
} from '../validators/gradingScale.validator.js';
import {
  createGradingScale,
  getGradingScales,
  getGradingScaleById,
  updateGradingScale,
  setDefaultGradingScale,
  archiveGradingScale,
  deleteGradingScale
} from '../controllers/gradingScale.controller.js';

const router = Router();

router.get('/', validate(gradingScaleQuerySchema, 'query'), getGradingScales);
router.post('/', validate(createGradingScaleSchema, 'body'), createGradingScale);
router.get('/:id', getGradingScaleById);
router.patch('/:id', validate(updateGradingScaleSchema, 'body'), updateGradingScale);
router.patch('/:id/default', setDefaultGradingScale);
router.patch('/:id/archive', archiveGradingScale);
router.delete('/:id', deleteGradingScale);

export default router;
