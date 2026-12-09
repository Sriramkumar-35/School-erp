import asyncHandler from '../../../utils/asyncHandler.js';
import ApiResponse from '../../../utils/apiResponse.js';
import GradingScaleService from '../services/gradingScale.service.js';

export const createGradingScale = asyncHandler(async (req, res) => {
  const scale = await GradingScaleService.create(req.body, req.user._id);
  return ApiResponse.created(res, scale, 'Grading scale created successfully');
});

export const getGradingScales = asyncHandler(async (req, res) => {
  const data = await GradingScaleService.getAll(req.query);
  return ApiResponse.success(res, data, 'Grading scales fetched successfully');
});

export const getGradingScaleById = asyncHandler(async (req, res) => {
  const scale = await GradingScaleService.getById(req.params.id);
  return ApiResponse.success(res, scale, 'Grading scale fetched successfully');
});

export const updateGradingScale = asyncHandler(async (req, res) => {
  const scale = await GradingScaleService.update(req.params.id, req.body);
  return ApiResponse.success(res, scale, 'Grading scale updated successfully');
});

export const setDefaultGradingScale = asyncHandler(async (req, res) => {
  const scale = await GradingScaleService.setDefault(req.params.id);
  return ApiResponse.success(res, scale, 'Default grading scale updated successfully');
});

export const archiveGradingScale = asyncHandler(async (req, res) => {
  const scale = await GradingScaleService.archive(req.params.id);
  return ApiResponse.success(res, scale, 'Grading scale archived successfully');
});

export const deleteGradingScale = asyncHandler(async (req, res) => {
  const result = await GradingScaleService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Grading scale deleted successfully');
});

export default {
  createGradingScale,
  getGradingScales,
  getGradingScaleById,
  updateGradingScale,
  setDefaultGradingScale,
  archiveGradingScale,
  deleteGradingScale
};
