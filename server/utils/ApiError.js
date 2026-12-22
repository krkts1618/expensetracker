/**
 * Custom operational error class for predictable HTTP error responses.
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = Array.isArray(errors) ? errors : [];
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
