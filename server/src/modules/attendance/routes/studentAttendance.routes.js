import { Router } from 'express';
import {
  getStudentRoster,
  createStudentAttendance,
  bulkMarkStudentAttendance,
  updateStudentAttendance,
  getStudentAttendanceRecords,
  getStudentAttendanceSummary
} from '../controllers/studentAttendance.controller.js';
import {
  studentRosterQuerySchema,
  createStudentAttendanceSchema,
  bulkStudentAttendanceSchema,
  updateStudentAttendanceSchema,
  studentAttendanceQuerySchema,
  studentSummaryQuerySchema
} from '../validators/attendance.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/roster', validate(studentRosterQuerySchema, 'query'), getStudentRoster);
router.post('/bulk', validate(bulkStudentAttendanceSchema, 'body'), bulkMarkStudentAttendance);
router.get('/', validate(studentAttendanceQuerySchema, 'query'), getStudentAttendanceRecords);
router.post('/', validate(createStudentAttendanceSchema, 'body'), createStudentAttendance);
router.get('/:studentId/summary', validate(studentSummaryQuerySchema, 'query'), getStudentAttendanceSummary);
router.put('/:id', validate(updateStudentAttendanceSchema, 'body'), updateStudentAttendance);

export default router;
