import SectionService from '../services/section.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createSection = asyncHandler(async (req, res) => {
  const section = await SectionService.create(req.body, req.user._id);
  return ApiResponse.created(res, section, 'Section created successfully');
});

export const getSections = asyncHandler(async (req, res) => {
  const result = await SectionService.getAll(req.query);
  return ApiResponse.success(res, result, 'Sections fetched successfully');
});

export const getSectionById = asyncHandler(async (req, res) => {
  const section = await SectionService.getById(req.params.id);
  return ApiResponse.success(res, section, 'Section fetched successfully');
});

export const updateSection = asyncHandler(async (req, res) => {
  const section = await SectionService.update(req.params.id, req.body);
  return ApiResponse.success(res, section, 'Section updated successfully');
});

export const assignClassTeacher = asyncHandler(async (req, res) => {
  const section = await SectionService.assignClassTeacher(req.params.id, req.body.classTeacher);
  return ApiResponse.success(res, section, 'Class teacher updated successfully');
});

export const updateSectionStatus = asyncHandler(async (req, res) => {
  const section = await SectionService.updateStatus(req.params.id, req.body.status);
  return ApiResponse.success(res, section, `Section status updated to '${section.status}'`);
});

export const deleteSection = asyncHandler(async (req, res) => {
  const result = await SectionService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Section deleted successfully');
});
