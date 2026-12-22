import { query } from 'express-validator';

export const validateDashboardAnalyticsQuery = [
  query('month')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 12 })
    .withMessage('month must be an integer between 1 and 12.')
    .custom((_val, { req }) => {
      if (req.query.month && !req.query.year) {
        throw new Error('year is required when month is provided.');
      }
      return true;
    }),
  query('year')
    .optional({ values: 'falsy' })
    .isInt({ min: 2000, max: 2100 })
    .withMessage('year must be an integer between 2000 and 2100.')
    .custom((_val, { req }) => {
      if (req.query.year && !req.query.month) {
        throw new Error('month is required when year is provided.');
      }
      return true;
    }),
];

export const validateReportPeriodQuery = [
  query('month')
    .notEmpty()
    .withMessage('month query parameter is required.')
    .isInt({ min: 1, max: 12 })
    .withMessage('month must be an integer between 1 and 12.'),
  query('year')
    .notEmpty()
    .withMessage('year query parameter is required.')
    .isInt({ min: 2000, max: 2100 })
    .withMessage('year must be an integer between 2000 and 2100.'),
];

export const validateCsvExportQuery = [...validateDashboardAnalyticsQuery];
