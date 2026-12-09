import HolidayService from '../services/holiday.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createHoliday = asyncHandler(async (req, res) => {
  const holiday = await HolidayService.create(req.body, req.user._id);
  return ApiResponse.created(res, holiday, 'Holiday created successfully');
});

export const getHolidays = asyncHandler(async (req, res) => {
  const result = await HolidayService.getAll(req.query);
  return ApiResponse.success(res, result, 'Holidays fetched successfully');
});

export const deleteHoliday = asyncHandler(async (req, res) => {
  const result = await HolidayService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Holiday removed successfully');
});
