import mongoose from 'mongoose';
import User from '../models/User.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import { toSafeUser } from '../services/authService.js';

/**
 * Verifies the Bearer JWT from the Authorization header, loads the active
 * user from MongoDB (without password), and attaches req.user.
 */
export function createAuthMiddleware({ jwtSecret }) {
  return async function requireAuth(req, _res, next) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || typeof authHeader !== 'string') {
        return next(
          new ApiError(401, 'Authentication required. Missing Authorization header.')
        );
      }

      const parts = authHeader.trim().split(/\s+/);
      if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
        return next(
          new ApiError(401, 'Invalid Authorization header format. Expected Bearer token.')
        );
      }

      const token = parts[1];
      let decoded;
      try {
        decoded = verifyAccessToken({ token, jwtSecret });
      } catch (err) {
        if (err.name === 'TokenExpiredError') {
          return next(new ApiError(401, 'Session expired. Please sign in again.'));
        }
        return next(new ApiError(401, 'Invalid authentication token.'));
      }

      const subjectId = decoded?.sub;
      if (!subjectId || !mongoose.isValidObjectId(subjectId)) {
        return next(new ApiError(401, 'Invalid authentication token subject.'));
      }

      const user = await User.findById(subjectId);
      if (!user) {
        return next(
          new ApiError(401, 'Authenticated user account no longer exists.')
        );
      }

      req.user = toSafeUser(user);
      req.auth = {
        userId: req.user.id,
        issuedAt: decoded.iat,
        expiresAt: decoded.exp,
      };

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/**
 * Reusable authorization check rejecting authenticated users who attempt
 * to target a different user ID parameter with HTTP 403 Forbidden.
 */
export function requireMatchingUserParam(paramName = 'userId') {
  return function authorizeUserParam(req, _res, next) {
    if (!req.user?.id) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    const targetId = req.params[paramName];
    if (targetId && String(targetId) !== String(req.user.id)) {
      return next(
        new ApiError(403, 'You do not have permission to access another user account.')
      );
    }

    return next();
  };
}
