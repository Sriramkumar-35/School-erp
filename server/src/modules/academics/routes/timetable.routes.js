import { Router } from 'express';
import {
  createTimetableEntry,
  getTimetableEntries,
  updateTimetableEntry,
  deleteTimetableEntry
} from '../controllers/timetable.controller.js';
import {
  createTimetableSchema,
  updateTimetableSchema,
  timetableQuerySchema
} from '../validators/timetable.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(timetableQuerySchema, 'query'), getTimetableEntries);
router.post('/', validate(createTimetableSchema, 'body'), createTimetableEntry);
router.put('/:id', validate(updateTimetableSchema, 'body'), updateTimetableEntry);
router.delete('/:id', deleteTimetableEntry);

export default router;
