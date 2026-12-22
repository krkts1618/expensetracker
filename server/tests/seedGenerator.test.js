import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { isValidCategoryForType } from '../constants/categories.js';
import { calculateBudgetSummary } from '../utils/currency.js';
import { buildSeedDataset, parseSeedArgs } from '../utils/seedGenerator.js';

describe('seedGenerator utility', () => {
  it('generates at least 520 schema-valid transaction documents and 12 monthly budgets by default', () => {
    const userId = new mongoose.Types.ObjectId();
    const referenceDate = new Date('2026-12-22T10:00:00.000Z');
    const dataset = buildSeedDataset({ userId, referenceDate });

    assert.equal(dataset.transactions.length, 520);
    assert.equal(dataset.budgets.length, 12);
    assert.ok(dataset.transactions.length + dataset.budgets.length + 1 >= 500);

    const seenExpenseCategories = new Set();
    const seenIncomeCategories = new Set();
    const seenTypes = new Set();

    for (const tx of dataset.transactions) {
      assert.equal(String(tx.userId), String(userId));
      assert.ok(Number.isFinite(tx.amount) && tx.amount > 0);
      assert.ok(isValidCategoryForType(tx.category, tx.type));
      assert.ok(tx.date instanceof Date && !Number.isNaN(tx.date.getTime()));

      const validationError = new Transaction(tx).validateSync();
      assert.equal(validationError, undefined);

      seenTypes.add(tx.type);
      if (tx.type === 'expense') seenExpenseCategories.add(tx.category);
      if (tx.type === 'income') seenIncomeCategories.add(tx.category);
    }

    assert.deepEqual([...seenTypes].sort(), ['expense', 'income']);
    assert.ok(seenExpenseCategories.size >= 8);
    assert.ok(seenIncomeCategories.size >= 4);

    const statuses = new Set();
    const seenPeriods = new Set();

    for (const budget of dataset.budgets) {
      const validationError = new Budget(budget).validateSync();
      assert.equal(validationError, undefined);

      const periodKey = `${budget.year}-${budget.month}`;
      assert.equal(seenPeriods.has(periodKey), false);
      seenPeriods.add(periodKey);

      const monthExpenses = dataset.transactions
        .filter(
          (tx) =>
            tx.type === 'expense' &&
            tx.date.getUTCFullYear() === budget.year &&
            tx.date.getUTCMonth() + 1 === budget.month
        )
        .reduce((sum, tx) => sum + tx.amount, 0);

      const summary = calculateBudgetSummary({
        monthlyLimit: budget.monthlyLimit,
        totalExpenses: monthExpenses,
        month: budget.month,
        year: budget.year,
      });
      statuses.add(summary.status);
    }

    assert.ok(statuses.has('healthy'));
    assert.ok(statuses.has('warning'));
    assert.ok(statuses.has('exceeded'));
  });

  it('parses CLI flags cleanly and rejects invalid bounds', () => {
    const parsed = parseSeedArgs(
      ['--email=Alice@Example.com', '--count=600', '--months=6', '--reset'],
      {}
    );
    assert.equal(parsed.email, 'alice@example.com');
    assert.equal(parsed.count, 600);
    assert.equal(parsed.months, 6);
    assert.equal(parsed.reset, true);
    assert.equal(parsed.force, false);

    assert.throws(() => parseSeedArgs(['--count=0'], {}), /--count/);
    assert.throws(() => parseSeedArgs(['--months=40'], {}), /--months/);
  });
});
