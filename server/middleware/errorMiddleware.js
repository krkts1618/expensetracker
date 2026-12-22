import { formatErrorResponse } from '../utils/apiResponse.js';
import { redactMongoUri } from '../utils/sanitizeLog.js';

/**
 * Centralized Express error-handling middleware.
 * Normalizes operational errors, Mongoose validation/cast/duplicate errors,
 * and hides internal database details and stack traces in production.
 */
export function createErrorMiddleware({ isProduction = false } = {}) {
  return function errorMiddleware(err, _req, res, _next) {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal server error.';
    let errors = Array.isArray(err.errors) ? err.errors : [];

    // Malformed JSON payload from express.json()
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      statusCode = 400;
      message = 'Malformed JSON request payload.';
      errors = [];
    }

    // Request payload exceeds JSON_BODY_LIMIT
    if (err.type === 'entity.too.large') {
      statusCode = 413;
      message = 'Request payload exceeds the allowed size limit.';
      errors = [];
    }

    // Mongoose invalid ObjectId / field cast
    if (err.name === 'CastError') {
      statusCode = 400;
      message = `Invalid identifier format for "${err.path}".`;
      errors = [{ field: err.path, message: 'Must be a valid identifier.' }];
    }

    // Mongoose schema validation failure
    if (err.name === 'ValidationError' && err.errors) {
      statusCode = 400;
      message = 'Database schema validation failed.';
      errors = Object.values(err.errors).map((item) => ({
        field: item.path,
        message: item.message,
      }));
    }

    // MongoDB duplicate-key violation (E11000)
    if (err.code === 11000) {
      statusCode = 409;
      const duplicateFields = err.keyValue ? Object.keys(err.keyValue) : ['resource'];
      message = `Duplicate value detected for ${duplicateFields.join(', ')}.`;
      errors = duplicateFields.map((field) => ({
        field,
        message: 'Value already exists.',
      }));
    }

    // Protect production callers from internal database or stack leaks
    if (statusCode >= 500 && !err.isOperational) {
      const safeLogMessage = redactMongoUri(err.message || 'Unknown error');
      console.error(`[API Error ${statusCode}] ${safeLogMessage}`);
      if (isProduction) {
        message = 'Internal server error.';
        errors = [];
      } else {
        message = safeLogMessage;
      }
    }

    return res.status(statusCode).json(
      formatErrorResponse({
        message,
        errors,
        stack: !isProduction && statusCode >= 500 && !err.isOperational ? err.stack : undefined,
      })
    );
  };
}
