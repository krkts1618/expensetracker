import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { toSafeUser } from './authService.js';

/**
 * Loads the authenticated user's profile strictly using the JWT-verified ID.
 */
export async function getAuthenticatedUserProfile(authenticatedUserId) {
  if (!authenticatedUserId) {
    throw new ApiError(401, 'Authentication required.');
  }

  const user = await User.findById(authenticatedUserId);
  if (!user) {
    throw new ApiError(404, 'User profile not found.');
  }

  return toSafeUser(user);
}
