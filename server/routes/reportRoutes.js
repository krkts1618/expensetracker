import { Router } from 'express';
import {
  exportCsvReport,
  fetchCategoryReport,
  fetchMonthlyReport,
} from '../controllers/reportController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  validateCsvExportQuery,
  validateReportPeriodQuery,
} from '../validators/analyticsValidator.js';

export function createReportRouter({ requireAuth } = {}) {
  const router = Router();

  if (requireAuth) {
    router.use(requireAuth);
  }

  router.get(
    '/monthly',
    validateReportPeriodQuery,
    validateRequest,
    fetchMonthlyReport
  );
  router.get(
    '/category',
    validateReportPeriodQuery,
    validateRequest,
    fetchCategoryReport
  );
  router.get(
    '/export',
    validateCsvExportQuery,
    validateRequest,
    exportCsvReport
  );

  return router;
}
