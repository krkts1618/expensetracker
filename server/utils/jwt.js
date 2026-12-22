import jwt from 'jsonwebtoken';

const JWT_ISSUER = 'pennywise-api';
const JWT_AUDIENCE = 'pennywise-client';

/**
 * Signs a short-lived JWT access token containing only the user ID in `sub`
 * (never email, password, or other sensitive fields).
 */
export function signAccessToken({ userId, jwtSecret, jwtExpiresIn = '1h' }) {
  if (!userId) {
    throw new Error('Cannot sign JWT without a user ID subject.');
  }
  if (!jwtSecret) {
    throw new Error('Cannot sign JWT without JWT_SECRET.');
  }

  return jwt.sign({}, jwtSecret, {
    subject: String(userId),
    expiresIn: jwtExpiresIn,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

/**
 * Verifies a JWT signature, expiration, issuer, and audience.
 */
export function verifyAccessToken({ token, jwtSecret }) {
  if (!token || !jwtSecret) {
    throw new Error('Token and JWT secret are required for verification.');
  }

  return jwt.verify(token, jwtSecret, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}
