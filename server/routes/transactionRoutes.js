import { Router } from 'express';
import {
  createTransaction,
  deleteTransaction,
  getTransactionById,
  getTransactions,
  updateTransaction,
} from '../controllers/transactionController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  validateCreateTransaction,
  validateTransactionId,
  validateTransactionQuery,
  validateUpdateTransaction,
} from '../validators/transactionValidator.js';

export function createTransactionRouter({ requireAuth, writeRateLimiter } = {}) {
  const router = Router();
  const writeLimitMiddleware = writeRateLimiter ? [writeRateLimiter] : [];

  if (requireAuth) {
    router.use(requireAuth);
  }

  router.get('/', validateTransactionQuery, validateRequest, getTransactions);
  router.get('/:id', validateTransactionId, validateRequest, getTransactionById);
  router.post(
    '/',
    ...writeLimitMiddleware,
    validateCreateTransaction,
    validateRequest,
    createTransaction
  );
  router.put(
    '/:id',
    ...writeLimitMiddleware,
    validateUpdateTransaction,
    validateRequest,
    updateTransaction
  );
  router.delete(
    '/:id',
    ...writeLimitMiddleware,
    validateTransactionId,
    validateRequest,
    deleteTransaction
  );

  return router;
}
