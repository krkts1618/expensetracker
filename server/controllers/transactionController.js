import {
  createUserTransaction,
  deleteUserTransaction,
  getUserTransactionById,
  listUserTransactions,
  updateUserTransaction,
} from '../services/transactionService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getTransactions = asyncHandler(async (req, res) => {
  const data = await listUserTransactions(req.user.id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Transactions retrieved successfully.',
    data,
  });
});

export const getTransactionById = asyncHandler(async (req, res) => {
  const transaction = await getUserTransactionById(req.user.id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Transaction retrieved successfully.',
    data: { transaction },
  });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const transaction = await createUserTransaction(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Transaction created successfully.',
    data: { transaction },
  });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const transaction = await updateUserTransaction(
    req.user.id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Transaction updated successfully.',
    data: { transaction },
  });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const result = await deleteUserTransaction(req.user.id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Transaction deleted successfully.',
    data: result,
  });
});
