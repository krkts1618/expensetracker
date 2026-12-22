import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signAccessToken } from '../utils/jwt.js';

// Used only when an email is not found so bcrypt verification timing remains consistent
const DUMMY_PASSWORD_HASH =
  '$2b$10$CwTycUXWue0Thq9StjUM0uJ8u1qP9u4Q0sM5zS0S6R2q0Z1v0R0k2';

/**
 * Projects a Mongoose User document into a safe client DTO without password.
 */
export function toSafeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Registers a new user account, hashes the password with bcrypt, and issues a JWT.
 */
export async function registerUser({ name, email, password }, config) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);

  const createdUser = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: passwordHash,
  });

  const accessToken = signAccessToken({
    userId: createdUser._id,
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
  });

  return {
    user: toSafeUser(createdUser),
    accessToken,
    tokenType: 'Bearer',
    expiresIn: config.jwtExpiresIn,
  };
}

/**
 * Authenticates an existing user using normalized email and bcrypt.compare.
 * Always emits a generic 401 error on invalid credentials without revealing email existence.
 */
export async function loginUser({ email, password }, config) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  const candidateHash = user?.password || DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(password, candidateHash);

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const accessToken = signAccessToken({
    userId: user._id,
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
  });

  return {
    user: toSafeUser(user),
    accessToken,
    tokenType: 'Bearer',
    expiresIn: config.jwtExpiresIn,
  };
}
