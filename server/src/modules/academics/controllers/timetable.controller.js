import TimetableService from '../services/timetable.service.js';
import AcademicsStatsService from '../services/academicsStats.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createTimetableEntry = asyncHandler(async (req, res) => {
  const entry = await TimetableService.create(req.body, req.user._id);
  return ApiResponse.created(res, entry, 'Timetable slot scheduled successfully');
});

export const getTimetableEntries = asyncHandler(async (req, res) => {
  const result = await TimetableService.getAll(req.query);
  return ApiResponse.success(res, result, 'Timetable fetched successfully');
});

export const updateTimetableEntry = asyncHandler(async (req, res) => {
  const entry = await TimetableService.update(req.params.id, req.body);
  return ApiResponse.success(res, entry, 'Timetable slot updated successfully');
});

export const deleteTimetableEntry = asyncHandler(async (req, res) => {
  const result = await TimetableService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Timetable slot removed successfully');
});

export const getAcademicsStats = asyncHandler(async (req, res) => {
  const stats = await AcademicsStatsService.getDashboardStats(req.query);
  return ApiResponse.success(res, stats, 'Academic dashboard statistics fetched successfully');
});
