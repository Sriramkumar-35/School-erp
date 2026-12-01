import AuthService from '../services/auth.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await AuthService.login(email, password);
  return ApiResponse.success(res, result, 'Login successful');
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await AuthService.getMe(req.user._id);
  return ApiResponse.success(res, user, 'User profile fetched successfully');
});

export default { login, getMe };
