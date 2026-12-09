import { Router } from 'express';
import validate from '../../../middleware/validate.js';
import {
  markRosterQuerySchema,
  bulkMarksSchema,
  updateSingleMarkSchema
} from '../validators/mark.validator.js';
import {
  getMarkRoster,
  bulkSaveMarks,
  updateSingleMark
} from '../controllers/mark.controller.js';

const router = Router();

router.get('/roster', validate(markRosterQuerySchema, 'query'), getMarkRoster);
router.post('/bulk', validate(bulkMarksSchema, 'body'), bulkSaveMarks);
router.patch('/:id', validate(updateSingleMarkSchema, 'body'), updateSingleMark);

export default router;
