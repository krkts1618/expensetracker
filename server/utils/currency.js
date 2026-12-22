/**
 * Rounds a monetary amount cleanly to 2 decimal places to mitigate IEEE-754 float drift.
 */
export function roundCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Rounds percentage values cleanly to 2 decimal places.
 */
export function roundPercentage(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Computes monthly budget metrics and threshold status from database expenses.
 */
export function calculateBudgetSummary({ monthlyLimit, totalExpenses, month, year }) {
  const normalizedExpenses = roundCurrency(totalExpenses || 0);

  if (!monthlyLimit || monthlyLimit <= 0) {
    return {
      month,
      year,
      hasBudget: false,
      monthlyLimit: null,
      totalExpenses: normalizedExpenses,
      remainingBudget: null,
      budgetUsagePercentage: 0,
      status: 'unconfigured',
    };
  }

  const normalizedLimit = roundCurrency(monthlyLimit);
  const remainingBudget = roundCurrency(normalizedLimit - normalizedExpenses);
  const rawPercentage = (normalizedExpenses / normalizedLimit) * 100;
  const budgetUsagePercentage = roundPercentage(rawPercentage);

  let status = 'healthy';
  if (normalizedExpenses >= normalizedLimit || rawPercentage >= 100) {
    status = 'exceeded';
  } else if (rawPercentage >= 80) {
    status = 'warning';
  }

  return {
    month,
    year,
    hasBudget: true,
    monthlyLimit: normalizedLimit,
    totalExpenses: normalizedExpenses,
    remainingBudget,
    budgetUsagePercentage,
    status,
  };
}
