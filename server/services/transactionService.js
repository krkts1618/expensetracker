import Transaction from '../models/Transaction.js';
import { isValidCategoryForType } from '../constants/categories.js';
import { MAX_TRANSACTION_PAGE_SIZE } from '../validators/transactionValidator.js';
import { ApiError } from '../utils/ApiError.js';
import { roundCurrency } from '../utils/currency.js';
import { buildUserScopedFilter, findOwnedResource } from '../utils/ownership.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatTransaction(doc) {
  return {
    id: String(doc._id),
    title: doc.title,
    amount: roundCurrency(doc.amount),
    type: doc.type,
    category: doc.category,
    date: doc.date instanceof Date ? doc.date.toISOString() : new Date(doc.date).toISOString(),
    description: doc.description || '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function createUserTransaction(userId, payload) {
  const normalizedType = String(payload.type || '').trim().toLowerCase();
  const normalizedCategory = String(payload.category || '').trim();

  if (!isValidCategoryForType(normalizedCategory, normalizedType)) {
    throw new ApiError(
      400,
      `Category "${normalizedCategory}" is invalid for transaction type "${normalizedType}".`
    );
  }

  const created = await Transaction.create({
    userId,
    title: String(payload.title).trim(),
    amount: roundCurrency(payload.amount),
    type: normalizedType,
    category: normalizedCategory,
    date: new Date(payload.date),
    description: payload.description ? String(payload.description).trim() : '',
  });

  return formatTransaction(created);
}

export async function listUserTransactions(userId, query = {}) {
  const filter = buildUserScopedFilter(userId);

  if (query.search && String(query.search).trim()) {
    filter.title = {
      $regex: new RegExp(escapeRegex(String(query.search).trim()), 'i'),
    };
  }

  if (query.type && String(query.type).trim()) {
    filter.type = String(query.type).trim().toLowerCase();
  }

  if (query.category && String(query.category).trim()) {
    filter.category = String(query.category).trim();
  }

  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) {
      filter.date.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      const endStr = String(query.endDate).trim();
      const endDate = /^\d{4}-\d{2}-\d{2}$/.test(endStr)
        ? new Date(`${endStr}T23:59:59.999Z`)
        : new Date(endStr);
      filter.date.$lte = endDate;
    }
  }

  if (
    (query.minAmount !== undefined && query.minAmount !== '') ||
    (query.maxAmount !== undefined && query.maxAmount !== '')
  ) {
    filter.amount = {};
    if (query.minAmount !== undefined && query.minAmount !== '') {
      filter.amount.$gte = Number(query.minAmount);
    }
    if (query.maxAmount !== undefined && query.maxAmount !== '') {
      filter.amount.$lte = Number(query.maxAmount);
    }
  }

  const page = Math.max(1, Number.parseInt(query.page || '1', 10) || 1);
  const requestedLimit = Number.parseInt(query.limit || '10', 10) || 10;
  const limit = Math.min(MAX_TRANSACTION_PAGE_SIZE, Math.max(1, requestedLimit));
  const skip = (page - 1) * limit;
  const sortDirection =
    String(query.sortOrder || 'desc').trim().toLowerCase() === 'asc' ? 1 : -1;

  const [items, totalItems] = await Promise.all([
    Transaction.find(filter)
      .sort({ date: sortDirection, createdAt: sortDirection })
      .skip(skip)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

  return {
    transactions: items.map(formatTransaction),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page * limit < totalItems,
      hasPrevPage: page > 1,
    },
  };
}

export async function getUserTransactionById(userId, transactionId) {
  const transaction = await findOwnedResource(
    Transaction,
    transactionId,
    userId,
    'Transaction'
  );
  return formatTransaction(transaction);
}

export async function updateUserTransaction(userId, transactionId, payload = {}) {
  const transaction = await findOwnedResource(
    Transaction,
    transactionId,
    userId,
    'Transaction'
  );

  const updatableFields = ['title', 'amount', 'type', 'category', 'date', 'description'];
  const hasUpdates = updatableFields.some((field) => payload[field] !== undefined);

  if (!hasUpdates) {
    throw new ApiError(400, 'Provide at least one transaction field to update.');
  }

  if (payload.title !== undefined) {
    transaction.title = String(payload.title).trim();
  }
  if (payload.amount !== undefined) {
    transaction.amount = roundCurrency(payload.amount);
  }
  if (payload.type !== undefined) {
    transaction.type = String(payload.type).trim().toLowerCase();
  }
  if (payload.category !== undefined) {
    transaction.category = String(payload.category).trim();
  }
  if (payload.date !== undefined) {
    transaction.date = new Date(payload.date);
  }
  if (payload.description !== undefined) {
    transaction.description = String(payload.description).trim();
  }

  if (!isValidCategoryForType(transaction.category, transaction.type)) {
    throw new ApiError(
      400,
      `Category "${transaction.category}" is invalid for transaction type "${transaction.type}".`
    );
  }

  await transaction.save();
  return formatTransaction(transaction);
}

export async function deleteUserTransaction(userId, transactionId) {
  const deleted = await Transaction.findOneAndDelete(
    buildUserScopedFilter(userId, { _id: transactionId })
  );

  if (!deleted) {
    throw new ApiError(404, 'Transaction not found.');
  }

  return { deletedId: String(deleted._id) };
}
