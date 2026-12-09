import AcademicYearService from '../services/academicYear.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createAcademicYear = asyncHandler(async (req, res) => {
  const year = await AcademicYearService.create(req.body, req.user._id);
  return ApiResponse.created(res, year, 'Academic year created successfully');
});

export const getAcademicYears = asyncHandler(async (req, res) => {
  const result = await AcademicYearService.getAll(req.query);
  return ApiResponse.success(res, result, 'Academic years fetched successfully');
});

export const getAcademicYearById = asyncHandler(async (req, res) => {
  const year = await AcademicYearService.getById(req.params.id);
  return ApiResponse.success(res, year, 'Academic year fetched successfully');
});

export const updateAcademicYear = asyncHandler(async (req, res) => {
  const year = await AcademicYearService.update(req.params.id, req.body);
  return ApiResponse.success(res, year, 'Academic year updated successfully');
});

export const setCurrentAcademicYear = asyncHandler(async (req, res) => {
  const year = await AcademicYearService.setCurrent(req.params.id);
  return ApiResponse.success(res, year, `Academic year '${year.name}' set as current`);
});

export const updateAcademicYearStatus = asyncHandler(async (req, res) => {
  const year = await AcademicYearService.updateStatus(req.params.id, req.body.status);
  return ApiResponse.success(res, year, `Academic year status updated to '${year.status}'`);
});

export const deleteAcademicYear = asyncHandler(async (req, res) => {
  const result = await AcademicYearService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Academic year deleted successfully');
});
