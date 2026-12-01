import StudentService from '../services/student.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createStudent = asyncHandler(async (req, res) => {
  const student = await StudentService.createStudent(req.body, req.files, req.user._id);
  return ApiResponse.created(res, student, 'Student enrolled successfully');
});

export const getStudents = asyncHandler(async (req, res) => {
  const result = await StudentService.getStudents(req.query);
  return ApiResponse.success(res, result, 'Students fetched successfully');
});

export const getStudentById = asyncHandler(async (req, res) => {
  const student = await StudentService.getStudentById(req.params.id);
  return ApiResponse.success(res, student, 'Student details fetched successfully');
});

export const updateStudent = asyncHandler(async (req, res) => {
  const student = await StudentService.updateStudent(req.params.id, req.body, req.files);
  return ApiResponse.success(res, student, 'Student updated successfully');
});

export const updateStatus = asyncHandler(async (req, res) => {
  const student = await StudentService.updateStatus(req.params.id, req.body.status);
  return ApiResponse.success(res, student, `Student status updated to '${req.body.status}'`);
});

export const toggleArchive = asyncHandler(async (req, res) => {
  const student = await StudentService.toggleArchive(req.params.id, req.body?.isArchived);
  const action = student.isArchived ? 'archived' : 'restored';
  return ApiResponse.success(res, student, `Student successfully ${action}`);
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const result = await StudentService.deleteStudent(req.params.id);
  return ApiResponse.success(res, result, 'Student deleted permanently');
});

export const getStats = asyncHandler(async (req, res) => {
  const stats = await StudentService.getDashboardStats();
  return ApiResponse.success(res, stats, 'Dashboard statistics fetched successfully');
});

export default {
  createStudent,
  getStudents,
  getStudentById,
  updateStudent,
  updateStatus,
  toggleArchive,
  deleteStudent,
  getStats
};
