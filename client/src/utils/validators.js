import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants/finance';

/**
 * Client-side validation for transaction form inputs.
 * Enforces required fields, valid types, allowed categories, and positive numeric amounts.
 */
export function validateTransactionForm(values) {
  const errors = {};

  const trimmedTitle = (values.title || '').trim();
  if (!trimmedTitle) {
    errors.title = 'Transaction title is required.';
  } else if (trimmedTitle.length < 2) {
    errors.title = 'Title must be at least 2 characters.';
  } else if (trimmedTitle.length > 100) {
    errors.title = 'Title must be 100 characters or fewer.';
  }

  const rawAmount = String(values.amount ?? '').trim();
  const numericAmount = Number(rawAmount);
  if (!rawAmount) {
    errors.amount = 'Amount is required.';
  } else if (Number.isNaN(numericAmount) || !Number.isFinite(numericAmount)) {
    errors.amount = 'Enter a valid numeric amount.';
  } else if (numericAmount <= 0) {
    errors.amount = 'Amount must be greater than zero.';
  } else if (numericAmount > 100000000) {
    errors.amount = 'Amount exceeds the maximum single-entry limit.';
  }

  if (values.type !== 'income' && values.type !== 'expense') {
    errors.type = 'Select either Income or Expense.';
  }

  const allowedCategories =
    values.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!values.category || !values.category.trim()) {
    errors.category = 'Please choose a category.';
  } else if (!allowedCategories.includes(values.category)) {
    errors.category = `Choose a valid ${values.type} category.`;
  }

  if (!values.date || !values.date.trim()) {
    errors.date = 'Transaction date is required.';
  }

  if (values.description && values.description.trim().length > 300) {
    errors.description = 'Description cannot exceed 300 characters.';
  }

  return errors;
}

/**
 * Client-side validation for monthly budget creation and editing.
 */
export function validateBudgetForm(values) {
  const errors = {};

  const monthNum = Number.parseInt(values.month, 10);
  if (Number.isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
    errors.month = 'Select a valid month (1-12).';
  }

  const yearNum = Number.parseInt(values.year, 10);
  if (Number.isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
    errors.year = 'Enter a valid year between 2000 and 2100.';
  }

  const rawLimit = String(values.monthlyLimit ?? '').trim();
  const numericLimit = Number(rawLimit);
  if (!rawLimit) {
    errors.monthlyLimit = 'Monthly budget limit is required.';
  } else if (Number.isNaN(numericLimit) || !Number.isFinite(numericLimit)) {
    errors.monthlyLimit = 'Enter a valid numeric budget amount.';
  } else if (numericLimit <= 0) {
    errors.monthlyLimit = 'Monthly limit must be greater than zero.';
  }

  return errors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Evaluates password strength against the PennyWise password policy.
 */
export function evaluatePasswordStrength(password = '') {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;
  let label = 'Weak';
  if (score === 5) label = 'Strong';
  else if (score >= 4) label = 'Good';
  else if (score >= 3) label = 'Fair';

  return { checks, score, maxScore: 5, label, isValid: score === 5 };
}

/**
 * Client-side validation for login credentials.
 */
export function validateLoginForm(values) {
  const errors = {};
  const email = (values.email || '').trim().toLowerCase();

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  }

  return errors;
}

/**
 * Client-side validation for account registration.
 */
export function validateRegisterForm(values) {
  const errors = {};
  const name = (values.name || '').trim();
  const email = (values.email || '').trim().toLowerCase();
  const password = values.password || '';
  const confirmPassword = values.confirmPassword || '';

  if (!name) {
    errors.name = 'Full name is required.';
  } else if (name.length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  } else if (name.length > 80) {
    errors.name = 'Full name cannot exceed 80 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const strength = evaluatePasswordStrength(password);
  if (!password) {
    errors.password = 'Password is required.';
  } else if (!strength.isValid) {
    errors.password =
      'Password must be at least 8 characters with uppercase, lowercase, number, and symbol.';
  } else if (password.length > 128) {
    errors.password = 'Password cannot exceed 128 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}
