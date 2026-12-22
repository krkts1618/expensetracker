import { Router } from 'express';
import {
  createBudget,
  deleteBudget,
  getBudgetByPeriod,
  getBudgets,
  updateBudget,
} from '../controllers/budgetController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  validateBudgetId,
  validateBudgetMonthYear,
  validateCreateBudget,
  validateUpdateBudget,
} from '../validators/budgetValidator.js';

export function createBudgetRouter({ requireAuth, writeRateLimiter } = {}) {
  const router = Router();
  const writeLimitMiddleware = writeRateLimiter ? [writeRateLimiter] : [];

  if (requireAuth) {
    router.use(requireAuth);
  }

  router.get('/', getBudgets);
  router.get('/:month/:year', validateBudgetMonthYear, validateRequest, getBudgetByPeriod);
  router.post(
    '/',
    ...writeLimitMiddleware,
    validateCreateBudget,
    validateRequest,
    createBudget
  );
  router.put(
    '/:id',
    ...writeLimitMiddleware,
    validateUpdateBudget,
    validateRequest,
    updateBudget
  );
  router.delete(
    '/:id',
    ...writeLimitMiddleware,
    validateBudgetId,
    validateRequest,
    deleteBudget
  );

  return router;
}
