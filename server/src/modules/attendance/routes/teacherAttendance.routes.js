import { Router } from 'express';
import {
  getTeacherRoster,
  createTeacherAttendance,
  bulkMarkTeacherAttendance,
  updateTeacherAttendance,
  getTeacherAttendanceRecords,
  getTeacherAttendanceSummary
} from '../controllers/teacherAttendance.controller.js';
import {
  teacherRosterQuerySchema,
  createTeacherAttendanceSchema,
  bulkTeacherAttendanceSchema,
  updateTeacherAttendanceSchema,
  teacherAttendanceQuerySchema,
  teacherSummaryQuerySchema
} from '../validators/attendance.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/roster', validate(teacherRosterQuerySchema, 'query'), getTeacherRoster);
router.post('/bulk', validate(bulkTeacherAttendanceSchema, 'body'), bulkMarkTeacherAttendance);
router.get('/', validate(teacherAttendanceQuerySchema, 'query'), getTeacherAttendanceRecords);
router.post('/', validate(createTeacherAttendanceSchema, 'body'), createTeacherAttendance);
router.get('/:teacherId/summary', validate(teacherSummaryQuerySchema, 'query'), getTeacherAttendanceSummary);
router.put('/:id', validate(updateTeacherAttendanceSchema, 'body'), updateTeacherAttendance);

export default router;
