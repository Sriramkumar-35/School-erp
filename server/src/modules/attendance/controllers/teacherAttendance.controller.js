import TeacherAttendanceService from '../services/teacherAttendance.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const getTeacherRoster = asyncHandler(async (req, res) => {
  const result = await TeacherAttendanceService.getRoster(req.query);
  return ApiResponse.success(res, result, 'Teacher attendance roster fetched successfully');
});

export const createTeacherAttendance = asyncHandler(async (req, res) => {
  const record = await TeacherAttendanceService.createSingle(req.body, req.user._id);
  return ApiResponse.created(res, record, 'Teacher attendance recorded successfully');
});

export const bulkMarkTeacherAttendance = asyncHandler(async (req, res) => {
  const result = await TeacherAttendanceService.bulkMark(req.body, req.user._id);
  return ApiResponse.success(res, result, 'Teacher attendance saved successfully');
});

export const updateTeacherAttendance = asyncHandler(async (req, res) => {
  const record = await TeacherAttendanceService.updateSingle(req.params.id, req.body, req.user._id);
  return ApiResponse.success(res, record, 'Teacher attendance updated successfully');
});

export const getTeacherAttendanceRecords = asyncHandler(async (req, res) => {
  const result = await TeacherAttendanceService.getAll(req.query);
  return ApiResponse.success(res, result, 'Teacher attendance records fetched successfully');
});

export const getTeacherAttendanceSummary = asyncHandler(async (req, res) => {
  const result = await TeacherAttendanceService.getTeacherSummary(req.params.teacherId, req.query);
  return ApiResponse.success(res, result, 'Teacher attendance summary fetched successfully');
});
