import SubjectService from '../services/subject.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const createSubject = asyncHandler(async (req, res) => {
  const subject = await SubjectService.create(req.body, req.user._id);
  return ApiResponse.created(res, subject, 'Subject created successfully');
});

export const getSubjects = asyncHandler(async (req, res) => {
  const result = await SubjectService.getAll(req.query);
  return ApiResponse.success(res, result, 'Subjects fetched successfully');
});

export const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await SubjectService.getById(req.params.id);
  return ApiResponse.success(res, subject, 'Subject fetched successfully');
});

export const updateSubject = asyncHandler(async (req, res) => {
  const subject = await SubjectService.update(req.params.id, req.body);
  return ApiResponse.success(res, subject, 'Subject updated successfully');
});

export const updateSubjectStatus = asyncHandler(async (req, res) => {
  const subject = await SubjectService.updateStatus(req.params.id, req.body.status);
  return ApiResponse.success(res, subject, `Subject status updated to '${subject.status}'`);
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const result = await SubjectService.remove(req.params.id);
  return ApiResponse.success(res, result, 'Subject deleted successfully');
});
