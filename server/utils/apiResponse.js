/**
 * Builds consistent JSON API payloads across all endpoints.
 */
export function sendSuccess(res, { statusCode = 200, message = 'Operation completed', data = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function formatErrorResponse({ message = 'Request failed', errors = [], stack = undefined } = {}) {
  const payload = {
    success: false,
    message,
  };

  if (Array.isArray(errors) && errors.length > 0) {
    payload.errors = errors;
  }

  if (stack) {
    payload.stack = stack;
  }

  return payload;
}
