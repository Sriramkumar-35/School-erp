import asyncHandler from '../../../utils/asyncHandler.js';
import ApiResponse from '../../../utils/apiResponse.js';
import ExamTypeService from '../services/examType.service.js';

export const createExamType = asyncHandler(async (req, res) => {
  const examType = await ExamTypeService.create(req.body, req.user._id);
  return ApiResponse.created(res, examType, 'Exam type created successfully');
});

export const getExamTypes = asyncHandler(async (req, res) => {
  const data = await ExamTypeService.getAll(req.query);
  return ApiResponse.success(res, data, 'Exam types fetched successfully');
});

export const getExamTypeById = asyncHandler(async (req, res) => {
  const examType = await ExamTypeService.getById(req.params.id);
  return ApiResponse.success(res, examType, 'Exam type fetched successfully');
});

export const updateExamType = asyncHandler(async (req, res) => {
  const examType = await ExamTypeService.update(req.params.id, req.body);
  return ApiResponse.success(res, examType, 'Exam type updated successfully');
});

export const archiveExamType = asyncHandler(async (req, res) => {
  const examType = await ExamTypeService.archive(req.params.id);
  return ApiResponse.success(res, examType, 'Exam type archived successfully');
});

export const deleteExamType = asyncHandler(async (req, res) => {
  const result = await ExamTypeService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Exam type deleted successfully');
});

export default {
  createExamType,
  getExamTypes,
  getExamTypeById,
  updateExamType,
  archiveExamType,
  deleteExamType
};
