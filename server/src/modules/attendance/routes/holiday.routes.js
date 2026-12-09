import { Router } from 'express';
import { createHoliday, getHolidays, deleteHoliday } from '../controllers/holiday.controller.js';
import { createHolidaySchema, holidayQuerySchema } from '../validators/attendance.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(holidayQuerySchema, 'query'), getHolidays);
router.post('/', validate(createHolidaySchema, 'body'), createHoliday);
router.delete('/:id', deleteHoliday);

export default router;
