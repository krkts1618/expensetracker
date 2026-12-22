import { Router } from 'express';
import { createAuthController } from '../controllers/authController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { validateLogin, validateRegister } from '../validators/authValidator.js';

export function createAuthRouter({ config, requireAuth, authRateLimiter }) {
  const router = Router();
  const controller = createAuthController(config);
  const limiterMiddleware = authRateLimiter ? [authRateLimiter] : [];

  router.post(
    '/register',
    ...limiterMiddleware,
    validateRegister,
    validateRequest,
    controller.register
  );
  router.post(
    '/login',
    ...limiterMiddleware,
    validateLogin,
    validateRequest,
    controller.login
  );
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth, controller.me);

  return router;
}
