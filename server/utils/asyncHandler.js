/**
 * Wraps async Express route handlers so rejected promises forward cleanly
 * to the centralized error-handling middleware.
 */
export function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
