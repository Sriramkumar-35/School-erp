import TeacherService from '../services/teacher.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createTeacher = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.createTeacher(req.body, req.files, req.user._id);
  return ApiResponse.created(res, teacher, 'Teacher onboarded successfully');
});

export const getTeachers = asyncHandler(async (req, res) => {
  const result = await TeacherService.getTeachers(req.query);
  return ApiResponse.success(res, result, 'Teachers fetched successfully');
});

export const getTeacherById = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.getTeacherById(req.params.id);
  return ApiResponse.success(res, teacher, 'Teacher details fetched successfully');
});

export const updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.updateTeacher(req.params.id, req.body, req.files);
  return ApiResponse.success(res, teacher, 'Teacher updated successfully');
});

export const updateStatus = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.updateStatus(req.params.id, req.body.status);
  return ApiResponse.success(res, teacher, `Teacher status updated to '${req.body.status}'`);
});

export const toggleArchive = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.toggleArchive(req.params.id, req.body?.isArchived);
  const action = teacher.isArchived ? 'archived' : 'restored';
  return ApiResponse.success(res, teacher, `Teacher successfully ${action}`);
});

export const deleteTeacher = asyncHandler(async (req, res) => {
  const result = await TeacherService.deleteTeacher(req.params.id);
  return ApiResponse.success(res, result, 'Teacher deleted permanently');
});

export const getStats = asyncHandler(async (req, res) => {
  const stats = await TeacherService.getDashboardStats();
  return ApiResponse.success(res, stats, 'Teacher dashboard statistics fetched successfully');
});

export const uploadPhoto = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.uploadPhoto(req.params.id, req.file);
  return ApiResponse.success(res, teacher, 'Teacher photo uploaded successfully');
});

export const deletePhoto = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.deletePhoto(req.params.id);
  return ApiResponse.success(res, teacher, 'Teacher photo deleted successfully');
});

export const uploadDocuments = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.uploadDocuments(req.params.id, req.files);
  return ApiResponse.success(res, teacher, 'Documents uploaded successfully');
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const teacher = await TeacherService.deleteDocument(req.params.id, req.params.docId);
  return ApiResponse.success(res, teacher, 'Document deleted successfully');
});

export default {
  createTeacher,
  getTeachers,
  getTeacherById,
  updateTeacher,
  updateStatus,
  toggleArchive,
  deleteTeacher,
  getStats,
  uploadPhoto,
  deletePhoto,
  uploadDocuments,
  deleteDocument
};
