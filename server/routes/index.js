import { Router } from 'express';
import { createHealthRouter } from './healthRoutes.js';
import { createAuthRouter } from './authRoutes.js';
import { createUserRouter } from './userRoutes.js';
import { createTransactionRouter } from './transactionRoutes.js';
import { createBudgetRouter } from './budgetRoutes.js';
import { createAnalyticsRouter } from './analyticsRoutes.js';
import { createReportRouter } from './reportRoutes.js';

export function createApiRouter({
  config,
  requireAuth,
  authRateLimiter,
  writeRateLimiter,
}) {
  const router = Router();

  router.use('/health', createHealthRouter(config.nodeEnv));
  router.use('/auth', createAuthRouter({ config, requireAuth, authRateLimiter }));
  router.use('/users', createUserRouter({ requireAuth }));
  router.use(
    '/transactions',
    createTransactionRouter({ requireAuth, writeRateLimiter })
  );
  router.use('/budgets', createBudgetRouter({ requireAuth, writeRateLimiter }));
  router.use('/analytics', createAnalyticsRouter({ requireAuth }));
  router.use('/reports', createReportRouter({ requireAuth }));

  return router;
}
