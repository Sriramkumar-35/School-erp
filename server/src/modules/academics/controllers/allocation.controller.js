import AllocationService from '../services/allocation.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createAllocation = asyncHandler(async (req, res) => {
  const allocation = await AllocationService.create(req.body, req.user._id);
  return ApiResponse.created(res, allocation, 'Subject allocated to section successfully');
});

export const getAllocations = asyncHandler(async (req, res) => {
  const result = await AllocationService.getAll(req.query);
  return ApiResponse.success(res, result, 'Allocations fetched successfully');
});

export const updateAllocation = asyncHandler(async (req, res) => {
  const allocation = await AllocationService.update(req.params.id, req.body);
  return ApiResponse.success(res, allocation, 'Allocation updated successfully');
});

export const deleteAllocation = asyncHandler(async (req, res) => {
  const result = await AllocationService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Allocation removed successfully');
});
