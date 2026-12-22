import {
  createUserBudget,
  deleteUserBudget,
  getUserBudgetByPeriod,
  listUserBudgets,
  updateUserBudget,
} from '../services/budgetService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getBudgets = asyncHandler(async (req, res) => {
  const budgets = await listUserBudgets(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Budgets retrieved successfully.',
    data: { budgets },
  });
});

export const getBudgetByPeriod = asyncHandler(async (req, res) => {
  const data = await getUserBudgetByPeriod(
    req.user.id,
    req.params.month,
    req.params.year
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Monthly budget summary retrieved successfully.',
    data,
  });
});

export const createBudget = asyncHandler(async (req, res) => {
  const data = await createUserBudget(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Monthly budget created successfully.',
    data,
  });
});

export const updateBudget = asyncHandler(async (req, res) => {
  const data = await updateUserBudget(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Monthly budget updated successfully.',
    data,
  });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const result = await deleteUserBudget(req.user.id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Monthly budget deleted successfully.',
    data: result,
  });
});
