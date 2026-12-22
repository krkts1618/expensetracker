export const EXPENSE_CATEGORIES = [
  'Food',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills',
  'Healthcare',
  'Education',
  'Travel',
  'Housing',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Gift',
  'Other',
];

export const ALL_CATEGORIES = Array.from(
  new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])
);

export function isValidCategoryForType(category, type) {
  if (!category || !type) return false;
  if (type === 'expense') {
    return EXPENSE_CATEGORIES.includes(category);
  }
  if (type === 'income') {
    return INCOME_CATEGORIES.includes(category);
  }
  return false;
}
