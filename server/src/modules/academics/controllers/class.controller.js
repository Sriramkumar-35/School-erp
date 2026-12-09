import ClassService from '../services/class.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createClass = asyncHandler(async (req, res) => {
  const cls = await ClassService.create(req.body, req.user._id);
  return ApiResponse.created(res, cls, 'Class created successfully');
});

export const getClasses = asyncHandler(async (req, res) => {
  const result = await ClassService.getAll(req.query);
  return ApiResponse.success(res, result, 'Classes fetched successfully');
});

export const getClassById = asyncHandler(async (req, res) => {
  const cls = await ClassService.getById(req.params.id);
  return ApiResponse.success(res, cls, 'Class fetched successfully');
});

export const updateClass = asyncHandler(async (req, res) => {
  const cls = await ClassService.update(req.params.id, req.body);
  return ApiResponse.success(res, cls, 'Class updated successfully');
});

export const updateClassStatus = asyncHandler(async (req, res) => {
  const cls = await ClassService.updateStatus(req.params.id, req.body.status);
  return ApiResponse.success(res, cls, `Class status updated to '${cls.status}'`);
});

export const deleteClass = asyncHandler(async (req, res) => {
  const result = await ClassService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Class deleted successfully');
});
