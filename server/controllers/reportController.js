import {
  exportUserTransactionsCsv,
  getCategoryReport,
  getMonthlyReport,
} from '../services/reportService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const fetchMonthlyReport = asyncHandler(async (req, res) => {
  const month = Number.parseInt(req.query.month, 10);
  const year = Number.parseInt(req.query.year, 10);
  const data = await getMonthlyReport(req.user.id, month, year);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Monthly report retrieved successfully.',
    data,
  });
});

export const fetchCategoryReport = asyncHandler(async (req, res) => {
  const month = Number.parseInt(req.query.month, 10);
  const year = Number.parseInt(req.query.year, 10);
  const data = await getCategoryReport(req.user.id, month, year);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Category report retrieved successfully.',
    data,
  });
});

export const exportCsvReport = asyncHandler(async (req, res) => {
  const { month, year } = req.query;
  const { csvContent, filename } = await exportUserTransactionsCsv(req.user.id, {
    month,
    year,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(csvContent);
});
