import asyncHandler from '../../../utils/asyncHandler.js';
import ApiResponse from '../../../utils/apiResponse.js';
import ExamService from '../services/exam.service.js';
import ExamSubjectService from '../services/examSubject.service.js';

export const getExamDashboardStats = asyncHandler(async (req, res) => {
  const stats = await ExamService.getDashboardStats();
  return ApiResponse.success(res, stats, 'Examination dashboard statistics fetched successfully');
});

export const createExam = asyncHandler(async (req, res) => {
  const exam = await ExamService.create(req.body, req.user._id);
  return ApiResponse.created(res, exam, 'Exam created successfully');
});

export const getExams = asyncHandler(async (req, res) => {
  const data = await ExamService.getAll(req.query);
  return ApiResponse.success(res, data, 'Exams fetched successfully');
});

export const getExamById = asyncHandler(async (req, res) => {
  const exam = await ExamService.getById(req.params.id);
  return ApiResponse.success(res, exam, 'Exam fetched successfully');
});

export const updateExam = asyncHandler(async (req, res) => {
  const exam = await ExamService.update(req.params.id, req.body, req.user._id);
  return ApiResponse.success(res, exam, 'Exam updated successfully');
});

export const lockExamMarks = asyncHandler(async (req, res) => {
  const exam = await ExamService.lockMarks(req.params.id, req.user._id, req.body?.reason);
  return ApiResponse.success(res, exam, 'Exam marks locked successfully');
});

export const unlockExamMarks = asyncHandler(async (req, res) => {
  const exam = await ExamService.unlockMarks(req.params.id, req.user._id, req.body.reason);
  return ApiResponse.success(res, exam, 'Exam marks unlocked successfully');
});

export const archiveExam = asyncHandler(async (req, res) => {
  const exam = await ExamService.archive(req.params.id, req.user._id, req.body?.reason);
  return ApiResponse.success(res, exam, 'Exam archived successfully');
});

export const deleteExam = asyncHandler(async (req, res) => {
  const result = await ExamService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Exam deleted successfully');
});

// Exam Subject Schedule Handlers
export const getExamSubjects = asyncHandler(async (req, res) => {
  const data = await ExamSubjectService.listByExam(req.params.id);
  return ApiResponse.success(res, data, 'Exam schedule fetched successfully');
});

export const addExamSubject = asyncHandler(async (req, res) => {
  const item = await ExamSubjectService.addSubject(req.params.id, req.body, req.user._id);
  return ApiResponse.created(res, item, 'Subject added to exam schedule successfully');
});

export const updateExamSubject = asyncHandler(async (req, res) => {
  const item = await ExamSubjectService.updateSubject(
    req.params.id,
    req.params.examSubjectId,
    req.body
  );
  return ApiResponse.success(res, item, 'Exam subject schedule updated successfully');
});

export const removeExamSubject = asyncHandler(async (req, res) => {
  const result = await ExamSubjectService.removeSubject(req.params.id, req.params.examSubjectId);
  return ApiResponse.success(res, result, 'Subject removed from exam schedule successfully');
});

export default {
  getExamDashboardStats,
  createExam,
  getExams,
  getExamById,
  updateExam,
  lockExamMarks,
  unlockExamMarks,
  archiveExam,
  deleteExam,
  getExamSubjects,
  addExamSubject,
  updateExamSubject,
  removeExamSubject
};
