import { Router } from 'express';
import { getDashboardAnalytics } from '../controllers/analyticsController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { validateDashboardAnalyticsQuery } from '../validators/analyticsValidator.js';

export function createAnalyticsRouter({ requireAuth } = {}) {
  const router = Router();

  if (requireAuth) {
    router.use(requireAuth);
  }

  router.get(
    '/dashboard',
    validateDashboardAnalyticsQuery,
    validateRequest,
    getDashboardAnalytics
  );

  return router;
}
