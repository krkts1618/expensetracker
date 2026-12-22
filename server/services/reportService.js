import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import { roundCurrency, roundPercentage } from '../utils/currency.js';
import { buildTransactionsCsv } from '../utils/csv.js';
import { buildUserScopedFilter } from '../utils/ownership.js';
import { getMonthRangeUtc } from '../utils/period.js';
import { getUserPeriodAnalytics } from './analyticsService.js';

export async function getMonthlyReport(userId, month, year) {
  const analytics = await getUserPeriodAnalytics(userId, month, year, {
    includeRecent: false,
  });

  return {
    period: analytics.period,
    summary: {
      totalIncome: analytics.summary.totalIncome,
      totalExpenses: analytics.summary.totalExpenses,
      netBalance: analytics.summary.availableBalance,
      monthlyBudget: analytics.summary.monthlyBudget,
      hasBudget: analytics.summary.hasBudget,
      remainingBudget: analytics.summary.remainingBudget,
      budgetUsagePercentage: analytics.summary.budgetUsagePercentage,
      budgetStatus: analytics.summary.budgetStatus,
      transactionCount: analytics.transactionCount,
    },
    highestSpendingCategory: analytics.highestSpendingCategory,
    categoryBreakdown: analytics.categoryBreakdown,
    monthlyTrend: analytics.monthlyTrend,
  };
}

export async function getCategoryReport(userId, month, year) {
  const { start, end } = getMonthRangeUtc(month, year);

  const grouped = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(String(userId)),
        type: 'expense',
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
      },
    },
    { $sort: { total: -1, _id: 1 } },
  ]);

  const totalExpenses = roundCurrency(
    grouped.reduce((sum, item) => sum + (item.total || 0), 0)
  );

  const categories = grouped.map((item) => {
    const total = roundCurrency(item.total);
    return {
      category: item._id,
      total,
      percentage:
        totalExpenses > 0 ? roundPercentage((total / totalExpenses) * 100) : 0,
    };
  });

  return {
    period: { month, year, timezone: 'UTC' },
    totalExpenses,
    categories,
  };
}

export async function exportUserTransactionsCsv(userId, { month, year } = {}) {
  const filter = buildUserScopedFilter(userId);
  let filename = 'pennywise-transactions-all.csv';

  if (month && year) {
    const m = Number.parseInt(month, 10);
    const y = Number.parseInt(year, 10);
    const { start, end } = getMonthRangeUtc(m, y);
    filter.date = { $gte: start, $lt: end };
    filename = `pennywise-transactions-${y}-${String(m).padStart(2, '0')}.csv`;
  }

  const transactions = await Transaction.find(filter)
    .select('title amount type category date description -_id')
    .sort({ date: -1, createdAt: -1 });

  const csvContent = buildTransactionsCsv(transactions);

  return { csvContent, filename };
}
