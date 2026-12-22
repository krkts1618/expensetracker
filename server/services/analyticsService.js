import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { calculateBudgetSummary, roundCurrency, roundPercentage } from '../utils/currency.js';
import {
  getCurrentUtcPeriod,
  getMonthRangeUtc,
  getSixMonthWindowUtc,
} from '../utils/period.js';
import { buildUserScopedFilter } from '../utils/ownership.js';
import { formatTransaction } from './transactionService.js';

export function resolvePeriod(query = {}) {
  if (query.month && query.year) {
    return {
      month: Number.parseInt(query.month, 10),
      year: Number.parseInt(query.year, 10),
    };
  }
  return getCurrentUtcPeriod();
}

export function buildAggregatedFinancialMetrics({
  facetResult,
  budgetDoc,
  month,
  year,
  buckets,
}) {
  const totalsRows = facetResult?.monthlyTotals || [];
  const categoryRows = facetResult?.categoryBreakdown || [];
  const trendRows = facetResult?.monthlyTrend || [];

  let totalIncome = 0;
  let totalExpenses = 0;
  let transactionCount = 0;

  for (const row of totalsRows) {
    transactionCount += row.count || 0;
    if (row._id === 'income') {
      totalIncome = roundCurrency(row.total);
    } else if (row._id === 'expense') {
      totalExpenses = roundCurrency(row.total);
    }
  }

  const availableBalance = roundCurrency(totalIncome - totalExpenses);

  const budgetSummary = calculateBudgetSummary({
    monthlyLimit: budgetDoc ? budgetDoc.monthlyLimit : null,
    totalExpenses,
    month,
    year,
  });

  const categoryBreakdown = categoryRows
    .map((row) => {
      const total = roundCurrency(row.total);
      const percentage =
        totalExpenses > 0 ? roundPercentage((total / totalExpenses) * 100) : 0;
      return {
        category: row._id,
        total,
        percentage,
      };
    })
    .sort((a, b) => b.total - a.total);

  const highestSpendingCategory =
    categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;

  const trendMap = new Map();
  for (const row of trendRows) {
    const key = `${row._id.year}-${row._id.month}`;
    const entry = trendMap.get(key) || { income: 0, expenses: 0 };
    if (row._id.type === 'income') {
      entry.income = roundCurrency(row.total);
    } else if (row._id.type === 'expense') {
      entry.expenses = roundCurrency(row.total);
    }
    trendMap.set(key, entry);
  }

  const monthlyTrend = buckets.map((bucket) => {
    const values = trendMap.get(bucket.key) || { income: 0, expenses: 0 };
    return {
      month: bucket.month,
      year: bucket.year,
      label: bucket.label,
      income: values.income,
      expenses: values.expenses,
    };
  });

  return {
    summary: {
      totalIncome,
      totalExpenses,
      availableBalance,
      monthlyBudget: budgetSummary.hasBudget ? budgetSummary.monthlyLimit : 0,
      hasBudget: budgetSummary.hasBudget,
      remainingBudget: budgetSummary.hasBudget ? budgetSummary.remainingBudget : 0,
      budgetUsagePercentage: budgetSummary.budgetUsagePercentage,
      budgetStatus: budgetSummary.status,
    },
    transactionCount,
    highestSpendingCategory,
    categoryBreakdown,
    monthlyTrend,
  };
}

/**
 * Runs a single indexed $facet aggregation plus targeted budget and recent-5 queries
 * strictly scoped to the authenticated JWT user.
 */
export async function getUserPeriodAnalytics(userId, month, year, { includeRecent = true } = {}) {
  const { start, end } = getMonthRangeUtc(month, year);
  const { windowStart, windowEnd, buckets } = getSixMonthWindowUtc(month, year);

  const aggregatePromise = Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(String(userId)),
        date: { $gte: windowStart, $lt: windowEnd },
      },
    },
    {
      $facet: {
        monthlyTotals: [
          { $match: { date: { $gte: start, $lt: end } } },
          {
            $group: {
              _id: '$type',
              total: { $sum: '$amount' },
              count: { $sum: 1 },
            },
          },
        ],
        categoryBreakdown: [
          { $match: { date: { $gte: start, $lt: end }, type: 'expense' } },
          {
            $group: {
              _id: '$category',
              total: { $sum: '$amount' },
            },
          },
          { $sort: { total: -1, _id: 1 } },
        ],
        monthlyTrend: [
          {
            $group: {
              _id: {
                year: { $year: { date: '$date', timezone: 'UTC' } },
                month: { $month: { date: '$date', timezone: 'UTC' } },
                type: '$type',
              },
              total: { $sum: '$amount' },
            },
          },
        ],
      },
    },
  ]);

  const budgetPromise = Budget.findOne(
    buildUserScopedFilter(userId, { month, year })
  );

  const recentPromise = includeRecent
    ? Transaction.find(buildUserScopedFilter(userId))
        .sort({ date: -1, createdAt: -1 })
        .limit(5)
    : Promise.resolve([]);

  const [facetResults, budgetDoc, recentDocs] = await Promise.all([
    aggregatePromise,
    budgetPromise,
    recentPromise,
  ]);

  const metrics = buildAggregatedFinancialMetrics({
    facetResult: facetResults[0],
    budgetDoc,
    month,
    year,
    buckets,
  });

  return {
    period: { month, year, timezone: 'UTC' },
    summary: metrics.summary,
    transactionCount: metrics.transactionCount,
    highestSpendingCategory: metrics.highestSpendingCategory,
    recentTransactions: recentDocs.map(formatTransaction),
    categoryBreakdown: metrics.categoryBreakdown,
    monthlyTrend: metrics.monthlyTrend,
  };
}
