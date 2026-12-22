import { body, param } from 'express-validator';

export const validateBudgetId = [
  param('id')
    .isMongoId()
    .withMessage('Budget ID must be a valid MongoDB ObjectId.'),
];

export const validateBudgetMonthYear = [
  param('month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month parameter must be an integer between 1 and 12.'),
  param('year')
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year parameter must be an integer between 2000 and 2100.'),
];

export const validateCreateBudget = [
  body('month')
    .notEmpty()
    .withMessage('Month is required.')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be an integer between 1 and 12.'),
  body('year')
    .notEmpty()
    .withMessage('Year is required.')
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year must be an integer between 2000 and 2100.'),
  body('monthlyLimit')
    .notEmpty()
    .withMessage('Monthly limit is required.')
    .isFloat({ gt: 0 })
    .withMessage('Monthly limit must be a positive number greater than zero.')
    .custom((val) => Number.isFinite(Number(val)))
    .withMessage('Monthly limit must be a finite number.'),
];

export const validateUpdateBudget = [
  ...validateBudgetId,
  body('month')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be an integer between 1 and 12.'),
  body('year')
    .optional()
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year must be an integer between 2000 and 2100.'),
  body('monthlyLimit')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Monthly limit must be a positive number greater than zero.')
    .custom((val) => Number.isFinite(Number(val)))
    .withMessage('Monthly limit must be a finite number.'),
];
