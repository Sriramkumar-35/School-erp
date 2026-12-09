import { Router } from 'express';
import validate from '../../../middleware/validate.js';
import {
  publishOptionsSchema,
  reasonActionSchema
} from '../validators/exam.validator.js';
import {
  examResultsQuerySchema,
  bulkReportCardsQuerySchema
} from '../validators/mark.validator.js';
import {
  previewExamResults,
  publishExamResults,
  unpublishExamResults,
  getExamResults,
  getStudentExamHistory,
  getSingleReportCard,
  getBulkReportCards
} from '../controllers/result.controller.js';

const router = Router();

router.post('/exams/:examId/preview', previewExamResults);
router.get('/exams/:examId/preview', previewExamResults);
router.post('/exams/:examId/publish', validate(publishOptionsSchema, 'body'), publishExamResults);
router.post('/exams/:examId/unpublish', validate(reasonActionSchema, 'body'), unpublishExamResults);
router.get('/exams/:examId/report-cards', validate(bulkReportCardsQuerySchema, 'query'), getBulkReportCards);
router.get('/exams/:examId/students/:studentId', getSingleReportCard);
router.get('/exams/:examId', validate(examResultsQuerySchema, 'query'), getExamResults);
router.get('/students/:studentId', getStudentExamHistory);

export default router;
