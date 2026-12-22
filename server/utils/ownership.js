import { ApiError } from './ApiError.js';

/**
 * Builds a MongoDB query filter strictly scoped to the authenticated JWT user.
 * Any userId passed in request inputs is ignored to prevent IDOR attacks.
 */
export function buildUserScopedFilter(authenticatedUserId, extraFilter = {}) {
  if (!authenticatedUserId) {
    throw new ApiError(401, 'Authenticated user identity is required.');
  }

  const sanitizedExtra = { ...extraFilter };
  delete sanitizedExtra.userId;

  return {
    ...sanitizedExtra,
    userId: authenticatedUserId,
  };
}

/**
 * Fetches a resource owned by the authenticated user. Returns 404 when the
 * record does not exist or belongs to a different user, preventing ID enumeration.
 */
export async function findOwnedResource(Model, resourceId, authenticatedUserId, resourceLabel = 'Resource') {
  const filter = buildUserScopedFilter(authenticatedUserId, { _id: resourceId });
  const record = await Model.findOne(filter);

  if (!record) {
    throw new ApiError(404, `${resourceLabel} not found.`);
  }

  return record;
}

/**
 * Explicit ownership assertion helper when a record has already been retrieved.
 * Throws 403 Forbidden if an authenticated user attempts to access another user's record.
 */
export function assertResourceOwnership(resource, authenticatedUserId, resourceLabel = 'Resource') {
  if (!resource) {
    throw new ApiError(404, `${resourceLabel} not found.`);
  }

  const ownerId = resource.userId ? String(resource.userId) : String(resource._id);
  if (ownerId !== String(authenticatedUserId)) {
    throw new ApiError(403, `You do not have permission to access this ${resourceLabel.toLowerCase()}.`);
  }
}
