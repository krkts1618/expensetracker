import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

/**
 * Inspects express-validator outcomes and forwards a unified 400 ApiError
 * when any field, query, or route parameter fails validation.
 */
export function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = result.array({ onlyFirstError: true }).map((item) => ({
    field: item.path || item.param || 'request',
    message: item.msg,
  }));

  return next(new ApiError(400, 'Request validation failed.', formattedErrors));
}
