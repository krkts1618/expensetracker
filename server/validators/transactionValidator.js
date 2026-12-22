import { body, param, query } from 'express-validator';
import { TRANSACTION_TYPES } from '../models/Transaction.js';
import {
  ALL_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  isValidCategoryForType,
} from '../constants/categories.js';

export const MAX_TRANSACTION_PAGE_SIZE = 50;

export const validateTransactionId = [
  param('id')
    .isMongoId()
    .withMessage('Transaction ID must be a valid MongoDB ObjectId.'),
];

export const validateTransactionQuery = [
  query('search')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query cannot exceed 100 characters.'),
  query('type')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isIn(TRANSACTION_TYPES)
    .withMessage('Type filter must be "income" or "expense".'),
  query('category')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(ALL_CATEGORIES)
    .withMessage('Category filter must be a valid predefined category.'),
  query('startDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('startDate must be a valid ISO-8601 date.'),
  query('endDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('endDate must be a valid ISO-8601 date.')
    .custom((value, { req }) => {
      if (req.query.startDate) {
        const start = new Date(req.query.startDate);
        const end = new Date(value);
        if (start > end) {
          throw new Error('endDate must be on or after startDate.');
        }
      }
      return true;
    }),
  query('minAmount')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 })
    .withMessage('minAmount must be a non-negative number.'),
  query('maxAmount')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 })
    .withMessage('maxAmount must be a non-negative number.')
    .custom((value, { req }) => {
      if (req.query.minAmount !== undefined && req.query.minAmount !== '') {
        if (Number(value) < Number(req.query.minAmount)) {
          throw new Error('maxAmount must be greater than or equal to minAmount.');
        }
      }
      return true;
    }),
  query('sortOrder')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isIn(['asc', 'desc'])
    .withMessage('sortOrder must be either "asc" or "desc".'),
  query('page')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 })
    .withMessage('page must be an integer greater than or equal to 1.'),
  query('limit')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: MAX_TRANSACTION_PAGE_SIZE })
    .withMessage(`limit must be an integer between 1 and ${MAX_TRANSACTION_PAGE_SIZE}.`),
];

export const validateCreateTransaction = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Transaction title is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Title must be between 2 and 100 characters.'),
  body('amount')
    .notEmpty()
    .withMessage('Amount is required.')
    .isFloat({ gt: 0 })
    .withMessage('Amount must be a finite positive number greater than zero.')
    .custom((val) => Number.isFinite(Number(val)))
    .withMessage('Amount must be a finite number.'),
  body('type')
    .trim()
    .toLowerCase()
    .isIn(TRANSACTION_TYPES)
    .withMessage('Type must be either "income" or "expense".'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required.')
    .custom((category, { req }) => {
      const normalizedType = String(req.body.type || '').trim().toLowerCase();
      if (!TRANSACTION_TYPES.includes(normalizedType)) {
        return ALL_CATEGORIES.includes(category);
      }
      if (!isValidCategoryForType(category, normalizedType)) {
        const allowed =
          normalizedType === 'income'
            ? INCOME_CATEGORIES.join(', ')
            : EXPENSE_CATEGORIES.join(', ');
        throw new Error(
          `Invalid ${normalizedType} category. Allowed categories: ${allowed}.`
        );
      }
      return true;
    }),
  body('date')
    .notEmpty()
    .withMessage('Date is required.')
    .isISO8601()
    .withMessage('Date must be a valid ISO-8601 date.'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters.'),
];

export const validateUpdateTransaction = [
  ...validateTransactionId,
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Title must be between 2 and 100 characters.'),
  body('amount')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Amount must be a finite positive number greater than zero.')
    .custom((val) => Number.isFinite(Number(val)))
    .withMessage('Amount must be a finite number.'),
  body('type')
    .optional()
    .trim()
    .toLowerCase()
    .isIn(TRANSACTION_TYPES)
    .withMessage('Type must be either "income" or "expense".'),
  body('category')
    .optional()
    .trim()
    .isIn(ALL_CATEGORIES)
    .withMessage('Category must be a valid predefined category.')
    .custom((category, { req }) => {
      if (req.body.type) {
        const normalizedType = String(req.body.type).trim().toLowerCase();
        if (!isValidCategoryForType(category, normalizedType)) {
          throw new Error(`Category "${category}" is not valid for type "${normalizedType}".`);
        }
      }
      return true;
    }),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO-8601 date.'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters.'),
];
