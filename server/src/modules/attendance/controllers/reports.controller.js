import AttendanceStatsService from '../services/attendanceStats.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const getAttendanceStats = asyncHandler(async (req, res) => {
  const stats = await AttendanceStatsService.getDashboardStats(req.query);
  return ApiResponse.success(res, stats, 'Attendance dashboard stats fetched successfully');
});

export const getDailyAttendanceReport = asyncHandler(async (req, res) => {
  const report = await AttendanceStatsService.getDailyReport(req.query);
  return ApiResponse.success(res, report, 'Daily attendance report generated successfully');
});

export const getMonthlyAttendanceReport = asyncHandler(async (req, res) => {
  const report = await AttendanceStatsService.getMonthlyReport(req.query);
  return ApiResponse.success(res, report, 'Monthly attendance report generated successfully');
});

export const getStudentPercentageReport = asyncHandler(async (req, res) => {
  const report = await AttendanceStatsService.getStudentPercentages(req.query);
  return ApiResponse.success(res, report, 'Student percentage report generated successfully');
});

export const getLowAttendanceReport = asyncHandler(async (req, res) => {
  const report = await AttendanceStatsService.getLowAttendanceReport(req.query);
  return ApiResponse.success(res, report, 'Low attendance report generated successfully');
});

export const getTeacherAttendanceReport = asyncHandler(async (req, res) => {
  const report = await AttendanceStatsService.getTeacherSummaryReport(req.query);
  return ApiResponse.success(res, report, 'Teacher attendance report generated successfully');
});
