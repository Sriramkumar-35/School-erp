import asyncHandler from '../../../utils/asyncHandler.js';
import ApiResponse from '../../../utils/apiResponse.js';
import MarkService from '../services/mark.service.js';

export const getMarkRoster = asyncHandler(async (req, res) => {
  const data = await MarkService.getRoster(req.query);
  return ApiResponse.success(res, data, 'Marks entry sheet fetched successfully');
});

export const bulkSaveMarks = asyncHandler(async (req, res) => {
  const result = await MarkService.bulkSave(req.body, req.user);
  return ApiResponse.success(res, result, 'Marks saved successfully');
});

export const updateSingleMark = asyncHandler(async (req, res) => {
  const updated = await MarkService.updateSingle(req.params.id, req.body, req.user);
  return ApiResponse.success(res, updated, 'Mark record updated successfully');
});

export default {
  getMarkRoster,
  bulkSaveMarks,
  updateSingleMark
};
