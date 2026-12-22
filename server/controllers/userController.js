import { getAuthenticatedUserProfile } from '../services/userService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await getAuthenticatedUserProfile(req.user?.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'User profile retrieved.',
    data: { user },
  });
});
