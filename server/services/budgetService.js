import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateBudgetSummary, roundCurrency } from '../utils/currency.js';
import { buildUserScopedFilter, findOwnedResource } from '../utils/ownership.js';

function formatBudget(doc, summary) {
  return {
    id: String(doc._id),
    month: doc.month,
    year: doc.year,
    monthlyLimit: roundCurrency(doc.monthlyLimit),
    totalExpenses: summary.totalExpenses,
    remainingBudget: summary.remainingBudget,
    budgetUsagePercentage: summary.budgetUsagePercentage,
    status: summary.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Sums ONLY expense transactions for the given authenticated user in a UTC month.
 * Income transactions never contribute to budget consumption.
 */
export async function calculateMonthlyExpenses(userId, month, year) {
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const startOfNextMonth = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));

  const aggregated = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(String(userId)),
        type: 'expense',
        date: { $gte: startOfMonth, $lt: startOfNextMonth },
      },
    },
    {
      $group: {
        _id: null,
        totalExpenses: { $sum: '$amount' },
      },
    },
  ]);

  return roundCurrency(aggregated[0]?.totalExpenses || 0);
}

/**
 * Aggregates expense totals grouped by UTC year/month in one query to avoid N+1 lookups.
 */
async function getExpenseTotalsByPeriod(userId) {
  const grouped = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(String(userId)),
        type: 'expense',
      },
    },
    {
      $group: {
        _id: {
          year: { $year: { date: '$date', timezone: 'UTC' } },
          month: { $month: { date: '$date', timezone: 'UTC' } },
        },
        totalExpenses: { $sum: '$amount' },
      },
    },
  ]);

  const map = new Map();
  for (const row of grouped) {
    const key = `${row._id.year}-${row._id.month}`;
    map.set(key, roundCurrency(row.totalExpenses));
  }
  return map;
}

export async function createUserBudget(userId, payload) {
  const month = Number.parseInt(payload.month, 10);
  const year = Number.parseInt(payload.year, 10);
  const monthlyLimit = roundCurrency(payload.monthlyLimit);

  const existing = await Budget.findOne(
    buildUserScopedFilter(userId, { month, year })
  );
  if (existing) {
    throw new ApiError(409, 'A monthly budget already exists for this month and year.');
  }

  let created;
  try {
    created = await Budget.create({
      userId,
      month,
      year,
      monthlyLimit,
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'A monthly budget already exists for this month and year.');
    }
    throw err;
  }

  const totalExpenses = await calculateMonthlyExpenses(userId, month, year);
  const summary = calculateBudgetSummary({
    monthlyLimit: created.monthlyLimit,
    totalExpenses,
    month,
    year,
  });

  return {
    budget: formatBudget(created, summary),
    summary,
  };
}

export async function listUserBudgets(userId) {
  const [budgets, expenseMap] = await Promise.all([
    Budget.find(buildUserScopedFilter(userId)).sort({ year: -1, month: -1 }),
    getExpenseTotalsByPeriod(userId),
  ]);

  return budgets.map((doc) => {
    const totalExpenses = expenseMap.get(`${doc.year}-${doc.month}`) || 0;
    const summary = calculateBudgetSummary({
      monthlyLimit: doc.monthlyLimit,
      totalExpenses,
      month: doc.month,
      year: doc.year,
    });
    return formatBudget(doc, summary);
  });
}

export async function getUserBudgetByPeriod(userId, monthInput, yearInput) {
  const month = Number.parseInt(monthInput, 10);
  const year = Number.parseInt(yearInput, 10);

  const [budget, totalExpenses] = await Promise.all([
    Budget.findOne(buildUserScopedFilter(userId, { month, year })),
    calculateMonthlyExpenses(userId, month, year),
  ]);

  const summary = calculateBudgetSummary({
    monthlyLimit: budget ? budget.monthlyLimit : null,
    totalExpenses,
    month,
    year,
  });

  return {
    budget: budget ? formatBudget(budget, summary) : null,
    summary,
  };
}

export async function updateUserBudget(userId, budgetId, payload = {}) {
  const budget = await findOwnedResource(Budget, budgetId, userId, 'Budget');

  const updatableFields = ['month', 'year', 'monthlyLimit'];
  const hasUpdates = updatableFields.some((field) => payload[field] !== undefined);

  if (!hasUpdates) {
    throw new ApiError(400, 'Provide at least one budget field to update.');
  }

  if (payload.month !== undefined) {
    budget.month = Number.parseInt(payload.month, 10);
  }
  if (payload.year !== undefined) {
    budget.year = Number.parseInt(payload.year, 10);
  }
  if (payload.monthlyLimit !== undefined) {
    budget.monthlyLimit = roundCurrency(payload.monthlyLimit);
  }

  try {
    await budget.save();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'A monthly budget already exists for that month and year.');
    }
    throw err;
  }

  const totalExpenses = await calculateMonthlyExpenses(userId, budget.month, budget.year);
  const summary = calculateBudgetSummary({
    monthlyLimit: budget.monthlyLimit,
    totalExpenses,
    month: budget.month,
    year: budget.year,
  });

  return {
    budget: formatBudget(budget, summary),
    summary,
  };
}

export async function deleteUserBudget(userId, budgetId) {
  const deleted = await Budget.findOneAndDelete(
    buildUserScopedFilter(userId, { _id: budgetId })
  );

  if (!deleted) {
    throw new ApiError(404, 'Budget not found.');
  }

  return { deletedId: String(deleted._id) };
}
