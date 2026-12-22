import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Loads environment variables from server/.env when available and validates
 * required configuration without logging sensitive credentials.
 */
export function loadEnvironment({ env = process.env, skipDotenv = false } = {}) {
  if (!skipDotenv) {
    dotenv.config({ path: path.resolve(__dirname, '../.env') });
  }

  const errors = [];
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const port = Number.parseInt(env.PORT || '5000', 10);
  if (Number.isNaN(port) || port < 1 || port > 65535) {
    errors.push('PORT must be a valid TCP port number between 1 and 65535.');
  }

  const mongodbUri = (env.MONGODB_URI || '').trim();
  if (!mongodbUri) {
    errors.push('MONGODB_URI is required. Configure it in server/.env.');
  } else if (
    !mongodbUri.startsWith('mongodb://') &&
    !mongodbUri.startsWith('mongodb+srv://')
  ) {
    errors.push('MONGODB_URI must start with "mongodb://" or "mongodb+srv://".');
  } else if (
    mongodbUri.includes('<username>') ||
    mongodbUri.includes('<password>') ||
    mongodbUri.includes('<db_password>') ||
    mongodbUri.includes('<cluster>')
  ) {
    errors.push(
      'MONGODB_URI still contains placeholder tokens (<username>, <password>, <db_password>, or <cluster>). Replace them with your MongoDB Atlas credentials in server/.env.'
    );
  }

  const rawClientUrl = (env.CLIENT_URL || '').trim();
  if (isProduction && !rawClientUrl) {
    errors.push('CLIENT_URL is required when NODE_ENV=production.');
  }

  const clientUrls = (rawClientUrl || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (isProduction && clientUrls.includes('*')) {
    errors.push('CLIENT_URL cannot use wildcard "*" in production.');
  }

  const rateLimitWindowMs = Number.parseInt(env.RATE_LIMIT_WINDOW_MS || '900000', 10);
  const rateLimitMax = Number.parseInt(env.RATE_LIMIT_MAX || '100', 10);
  const authRateLimitWindowMs = Number.parseInt(
    env.AUTH_RATE_LIMIT_WINDOW_MS || '900000',
    10
  );
  const authRateLimitMax = Number.parseInt(env.AUTH_RATE_LIMIT_MAX || '10', 10);

  if (Number.isNaN(rateLimitWindowMs) || rateLimitWindowMs <= 0) {
    errors.push('RATE_LIMIT_WINDOW_MS must be a positive integer.');
  }

  if (Number.isNaN(rateLimitMax) || rateLimitMax <= 0) {
    errors.push('RATE_LIMIT_MAX must be a positive integer.');
  }

  if (Number.isNaN(authRateLimitWindowMs) || authRateLimitWindowMs <= 0) {
    errors.push('AUTH_RATE_LIMIT_WINDOW_MS must be a positive integer.');
  }

  if (Number.isNaN(authRateLimitMax) || authRateLimitMax <= 0) {
    errors.push('AUTH_RATE_LIMIT_MAX must be a positive integer.');
  }

  const jwtSecret = (env.JWT_SECRET || '').trim();
  if (!jwtSecret) {
    errors.push('JWT_SECRET is required. Configure a strong random secret in server/.env.');
  } else if (
    jwtSecret === 'your_random_secret' ||
    jwtSecret === 'replace_with_a_long_random_secret_in_phase_3' ||
    (jwtSecret.startsWith('<') && jwtSecret.endsWith('>'))
  ) {
    errors.push('JWT_SECRET still contains a placeholder value. Replace it with a strong random secret.');
  } else if (isProduction && jwtSecret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters in production.');
  } else if (jwtSecret.length < 16) {
    errors.push('JWT_SECRET must be at least 16 characters.');
  }

  const jwtExpiresIn = (env.JWT_EXPIRES_IN || '1h').trim();
  if (!jwtExpiresIn) {
    errors.push('JWT_EXPIRES_IN must be a valid expiration duration (e.g., 1h).');
  }

  const bcryptRounds = Number.parseInt(env.BCRYPT_ROUNDS || '12', 10);
  const minBcryptRounds = isProduction ? 10 : 4;
  if (
    Number.isNaN(bcryptRounds) ||
    bcryptRounds < minBcryptRounds ||
    bcryptRounds > 15
  ) {
    errors.push(
      `BCRYPT_ROUNDS must be an integer between ${minBcryptRounds} and 15.`
    );
  }

  if (errors.length > 0) {
    const error = new Error(`Environment validation failed:\n- ${errors.join('\n- ')}`);
    error.validationErrors = errors;
    throw error;
  }

  return {
    nodeEnv,
    isProduction,
    port,
    mongodbUri,
    clientUrls,
    jsonBodyLimit: (env.JSON_BODY_LIMIT || '100kb').trim(),
    rateLimitWindowMs,
    rateLimitMax,
    authRateLimitWindowMs,
    authRateLimitMax,
    jwtSecret,
    jwtExpiresIn,
    bcryptRounds,
  };
}
