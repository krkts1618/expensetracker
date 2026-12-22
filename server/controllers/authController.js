import { loginUser, registerUser } from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createAuthController(config) {
  return {
    register: asyncHandler(async (req, res) => {
      const { name, email, password } = req.body;
      const authResult = await registerUser({ name, email, password }, config);

      return sendSuccess(res, {
        statusCode: 201,
        message: 'Account registered successfully.',
        data: authResult,
      });
    }),

    login: asyncHandler(async (req, res) => {
      const { email, password } = req.body;
      const authResult = await loginUser({ email, password }, config);

      return sendSuccess(res, {
        statusCode: 200,
        message: 'Signed in successfully.',
        data: authResult,
      });
    }),

    logout: asyncHandler(async (_req, res) => {
      return sendSuccess(res, {
        statusCode: 200,
        message:
          'Session cleared on client. Note: stateless JWT access tokens remain valid until their natural expiration if copied elsewhere.',
        data: {
          stateless: true,
        },
      });
    }),

    me: asyncHandler(async (req, res) => {
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Authenticated user retrieved.',
        data: {
          user: req.user,
        },
      });
    }),
  };
}
