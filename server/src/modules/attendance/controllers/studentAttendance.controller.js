import StudentAttendanceService from '../services/studentAttendance.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const getStudentRoster = asyncHandler(async (req, res) => {
  const result = await StudentAttendanceService.getRoster(req.query);
  return ApiResponse.success(res, result, 'Student attendance roster fetched successfully');
});

export const createStudentAttendance = asyncHandler(async (req, res) => {
  const record = await StudentAttendanceService.createSingle(req.body, req.user._id);
  return ApiResponse.created(res, record, 'Student attendance recorded successfully');
});

export const bulkMarkStudentAttendance = asyncHandler(async (req, res) => {
  const result = await StudentAttendanceService.bulkMark(req.body, req.user._id);
  return ApiResponse.success(res, result, 'Section attendance saved successfully');
});

export const updateStudentAttendance = asyncHandler(async (req, res) => {
  const record = await StudentAttendanceService.updateSingle(req.params.id, req.body, req.user._id);
  return ApiResponse.success(res, record, 'Student attendance updated successfully');
});

export const getStudentAttendanceRecords = asyncHandler(async (req, res) => {
  const result = await StudentAttendanceService.getAll(req.query);
  return ApiResponse.success(res, result, 'Student attendance records fetched successfully');
});

export const getStudentAttendanceSummary = asyncHandler(async (req, res) => {
  const result = await StudentAttendanceService.getStudentSummary(req.params.studentId, req.query);
  return ApiResponse.success(res, result, 'Student attendance summary fetched successfully');
});
