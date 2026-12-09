import asyncHandler from '../../../utils/asyncHandler.js';
import ApiResponse from '../../../utils/apiResponse.js';
import ResultService from '../services/result.service.js';

export const previewExamResults = asyncHandler(async (req, res) => {
  const preview = await ResultService.previewResults(req.params.examId, {
    enableGraceMarks: req.body?.enableGraceMarks ?? (req.query.enableGraceMarks === 'true' ? true : undefined)
  });
  return ApiResponse.success(res, preview, 'Exam results preview generated successfully');
});

export const publishExamResults = asyncHandler(async (req, res) => {
  const published = await ResultService.publishResults(req.params.examId, req.user._id, req.body || {});
  return ApiResponse.success(res, published, 'Exam results published successfully');
});

export const unpublishExamResults = asyncHandler(async (req, res) => {
  const exam = await ResultService.unpublishResults(req.params.examId, req.user._id, req.body);
  return ApiResponse.success(res, exam, 'Exam results unpublished successfully');
});

export const getExamResults = asyncHandler(async (req, res) => {
  const data = await ResultService.getExamResults(req.params.examId, req.query);
  return ApiResponse.success(res, data, 'Exam results fetched successfully');
});

export const getStudentExamHistory = asyncHandler(async (req, res) => {
  const data = await ResultService.getStudentResultsAcrossExams(req.params.studentId);
  return ApiResponse.success(res, data, 'Student exam results history fetched successfully');
});

export const getSingleReportCard = asyncHandler(async (req, res) => {
  const data = await ResultService.getSingleReportCard(req.params.examId, req.params.studentId);
  return ApiResponse.success(res, data, 'Student report card data fetched successfully');
});

export const getBulkReportCards = asyncHandler(async (req, res) => {
  const data = await ResultService.getBulkReportCards(req.params.examId, req.query);
  return ApiResponse.success(res, data, 'Bulk report cards data fetched successfully');
});

// Performance Analytics Reports
export const getExamSummaryReport = asyncHandler(async (req, res) => {
  const data = await ResultService.getExamSummary(req.query);
  return ApiResponse.success(res, data, 'Exam summary report fetched successfully');
});

export const getToppersReport = asyncHandler(async (req, res) => {
  const data = await ResultService.getToppers(req.query);
  return ApiResponse.success(res, data, 'Toppers report fetched successfully');
});

export const getSubjectAnalysisReport = asyncHandler(async (req, res) => {
  const data = await ResultService.getSubjectAnalysis(req.query);
  return ApiResponse.success(res, data, 'Subject-wise analysis fetched successfully');
});

export const getGradeDistributionReport = asyncHandler(async (req, res) => {
  const data = await ResultService.getGradeDistribution(req.query);
  return ApiResponse.success(res, data, 'Grade distribution report fetched successfully');
});

export const getFailedStudentsReport = asyncHandler(async (req, res) => {
  const data = await ResultService.getFailedStudents(req.query);
  return ApiResponse.success(res, data, 'Failed students report fetched successfully');
});

export default {
  previewExamResults,
  publishExamResults,
  unpublishExamResults,
  getExamResults,
  getStudentExamHistory,
  getSingleReportCard,
  getBulkReportCards,
  getExamSummaryReport,
  getToppersReport,
  getSubjectAnalysisReport,
  getGradeDistributionReport,
  getFailedStudentsReport
};
