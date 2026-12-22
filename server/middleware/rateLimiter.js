import rateLimit from 'express-rate-limit';
import { formatErrorResponse } from '../utils/apiResponse.js';

/**
 * General API rate limiter protecting all /api/* routes against abuse.
 */
export function createApiRateLimiter({ windowMs = 900000, max = 100 } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json(
        formatErrorResponse({
          message: 'Too many requests from this IP address. Please try again later.',
        })
      );
    },
  });
}

/**
 * Stricter rate limiter applied to authentication endpoints (login/register)
 * to mitigate brute-force and credential-stuffing attacks.
 */
export function createAuthRateLimiter({ windowMs = 900000, max = 10 } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json(
        formatErrorResponse({
          message:
            'Too many authentication attempts from this IP. Please try again later.',
        })
      );
    },
  });
}
