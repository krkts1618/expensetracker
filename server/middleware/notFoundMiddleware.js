import { ApiError } from '../utils/ApiError.js';

/**
 * Catches requests that did not match any registered Express route.
 */
export function notFoundMiddleware(req, _res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found.`));
}
