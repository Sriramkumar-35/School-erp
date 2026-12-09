import { Router } from 'express';
import validate from '../../../middleware/validate.js';
import { examReportQuerySchema } from '../validators/mark.validator.js';
import {
  getExamSummaryReport,
  getToppersReport,
  getSubjectAnalysisReport,
  getGradeDistributionReport,
  getFailedStudentsReport
} from '../controllers/result.controller.js';

const router = Router();

router.get('/summary', validate(examReportQuerySchema, 'query'), getExamSummaryReport);
router.get('/toppers', validate(examReportQuerySchema, 'query'), getToppersReport);
router.get('/subject-analysis', validate(examReportQuerySchema, 'query'), getSubjectAnalysisReport);
router.get('/grade-distribution', validate(examReportQuerySchema, 'query'), getGradeDistributionReport);
router.get('/failed-students', validate(examReportQuerySchema, 'query'), getFailedStudentsReport);

export default router;
