import { Router } from 'express';
import {
  getDailyAttendanceReport,
  getMonthlyAttendanceReport,
  getStudentPercentageReport,
  getLowAttendanceReport,
  getTeacherAttendanceReport
} from '../controllers/reports.controller.js';
import {
  dailyReportQuerySchema,
  monthlyReportQuerySchema,
  studentPercentageReportQuerySchema,
  lowAttendanceReportQuerySchema,
  teacherReportQuerySchema
} from '../validators/attendance.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/daily', validate(dailyReportQuerySchema, 'query'), getDailyAttendanceReport);
router.get('/monthly', validate(monthlyReportQuerySchema, 'query'), getMonthlyAttendanceReport);
router.get('/student-percentages', validate(studentPercentageReportQuerySchema, 'query'), getStudentPercentageReport);
router.get('/low-attendance', validate(lowAttendanceReportQuerySchema, 'query'), getLowAttendanceReport);
router.get('/teachers', validate(teacherReportQuerySchema, 'query'), getTeacherAttendanceReport);

export default router;
