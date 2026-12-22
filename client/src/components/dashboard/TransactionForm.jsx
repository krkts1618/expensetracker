import { useEffect, useId, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../constants/finance';
import { useUI } from '../../hooks/useUI';
import {
  getCurrencySymbol,
  getTodayISODate,
  toInputDateValue,
} from '../../utils/formatters';
import { validateTransactionForm } from '../../utils/validators';
import Button from '../common/Button';
import PlaceholderNotice from '../common/PlaceholderNotice';

function buildInitialValues(initialValues) {
  if (!initialValues) {
    return {
      title: '',
      amount: '',
      type: 'expense',
      category: EXPENSE_CATEGORIES[0],
      date: getTodayISODate(),
      description: '',
    };
  }

  const normalizedType = initialValues.type === 'income' ? 'income' : 'expense';
  const validCategories =
    normalizedType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const fallbackCategory = validCategories[0];

  return {
    title: initialValues.title || '',
    amount: initialValues.amount !== undefined ? String(initialValues.amount) : '',
    type: normalizedType,
    category: validCategories.includes(initialValues.category)
      ? initialValues.category
      : fallbackCategory,
    date: toInputDateValue(initialValues.date),
    description: initialValues.description || '',
  };
}

export default function TransactionForm({
  mode = 'create',
  initialValues = null,
  onSubmit = null,
  onCancel = null,
}) {
  const { currency } = useUI();
  const currencySymbol = getCurrencySymbol(currency);

  const [values, setValues] = useState(() => buildInitialValues(initialValues));
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [validatedPreview, setValidatedPreview] = useState(false);

  useEffect(() => {
    setValues(buildInitialValues(initialValues));
    setTouched({});
    setErrors({});
    setApiError('');
    setValidatedPreview(false);
  }, [initialValues]);

  const titleId = useId();
  const amountId = useId();
  const categoryId = useId();
  const dateId = useId();
  const descriptionId = useId();

  const categoryOptions = useMemo(
    () => (values.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
    [values.type]
  );

  const updateField = (field, nextValue) => {
    setValidatedPreview(false);
    setApiError('');
    const updated = { ...values, [field]: nextValue };
    if (field === 'type') {
      const nextCategories =
        nextValue === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      if (!nextCategories.includes(updated.category)) {
        updated.category = nextCategories[0];
      }
    }
    setValues(updated);
    if (touched[field]) {
      setErrors(validateTransactionForm(updated));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateTransactionForm(values));
  };

  const handleReset = () => {
    setValues(buildInitialValues(initialValues));
    setTouched({});
    setErrors({});
    setApiError('');
    setValidatedPreview(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');
    setTouched({
      title: true,
      amount: true,
      type: true,
      category: true,
      date: true,
      description: true,
    });

    const validationErrors = validateTransactionForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    if (!onSubmit) {
      setValidatedPreview(true);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        amount: Number(values.amount),
        type: values.type,
        category: values.category,
        date: values.date,
        description: values.description.trim(),
      });
    } catch (err) {
      const fieldMsg = err.errors?.[0]?.message;
      setApiError(fieldMsg || err.message || 'Unable to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputBaseClass =
    'w-full min-h-[42px] rounded-xl border bg-elevated/70 px-3.5 py-2 text-sm text-ink placeholder:text-muted/75 transition-colors focus:outline-none focus:ring-2 disabled:opacity-60';

  const submitLabel = !onSubmit
    ? 'Validate Entry'
    : submitting
      ? mode === 'edit'
        ? 'Updating...'
        : 'Saving...'
      : mode === 'edit'
        ? 'Save Changes'
        : 'Add Transaction';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {apiError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs sm:text-sm text-ink"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <span>{apiError}</span>
        </div>
      ) : null}

      {/* Transaction Type Selector */}
      <div>
        <span className="block text-xs font-medium text-muted mb-1.5">
          Transaction Type <span className="text-danger">*</span>
        </span>
        <div
          role="radiogroup"
          aria-label="Transaction type"
          className="grid grid-cols-2 gap-2.5"
        >
          {[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ].map((option) => {
            const active = values.type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                disabled={submitting}
                aria-checked={active}
                onClick={() => updateField('type', option.value)}
                className={[
                  'min-h-[42px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-60',
                  active
                    ? option.value === 'income'
                      ? 'border-success/50 bg-success/15 text-success'
                      : 'border-brand/50 bg-brand/15 text-ink'
                    : 'border-line bg-elevated/50 text-muted hover:text-ink hover:bg-elevated',
                ].join(' ')}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {touched.type && errors.type ? (
          <p className="mt-1.5 text-xs text-danger">{errors.type}</p>
        ) : null}
      </div>

      {/* Title */}
      <div>
        <label htmlFor={titleId} className="block text-xs font-medium text-muted mb-1.5">
          Title <span className="text-danger">*</span>
        </label>
        <input
          id={titleId}
          type="text"
          disabled={submitting}
          value={values.title}
          onChange={(e) => updateField('title', e.target.value)}
          onBlur={() => handleBlur('title')}
          placeholder="e.g., Grocery market, Monthly salary"
          aria-invalid={Boolean(touched.title && errors.title)}
          aria-describedby={touched.title && errors.title ? `${titleId}-error` : undefined}
          className={[
            inputBaseClass,
            touched.title && errors.title
              ? 'border-danger focus:border-danger focus:ring-danger/30'
              : 'border-line focus:border-brand focus:ring-brand/30',
          ].join(' ')}
        />
        {touched.title && errors.title ? (
          <p id={`${titleId}-error`} className="mt-1.5 text-xs text-danger">
            {errors.title}
          </p>
        ) : null}
      </div>

      {/* Amount & Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={amountId} className="block text-xs font-medium text-muted mb-1.5">
            Amount ({currency}) <span className="text-danger">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3.5 text-sm font-medium text-muted">
              {currencySymbol}
            </span>
            <input
              id={amountId}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              disabled={submitting}
              value={values.amount}
              onChange={(e) => updateField('amount', e.target.value)}
              onBlur={() => handleBlur('amount')}
              placeholder="0.00"
              aria-invalid={Boolean(touched.amount && errors.amount)}
              aria-describedby={touched.amount && errors.amount ? `${amountId}-error` : undefined}
              className={[
                inputBaseClass,
                'pl-9 tabular-nums-financial',
                touched.amount && errors.amount
                  ? 'border-danger focus:border-danger focus:ring-danger/30'
                  : 'border-line focus:border-brand focus:ring-brand/30',
              ].join(' ')}
            />
          </div>
          {touched.amount && errors.amount ? (
            <p id={`${amountId}-error`} className="mt-1.5 text-xs text-danger">
              {errors.amount}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor={dateId} className="block text-xs font-medium text-muted mb-1.5">
            Date <span className="text-danger">*</span>
          </label>
          <input
            id={dateId}
            type="date"
            disabled={submitting}
            value={values.date}
            onChange={(e) => updateField('date', e.target.value)}
            onBlur={() => handleBlur('date')}
            aria-invalid={Boolean(touched.date && errors.date)}
            aria-describedby={touched.date && errors.date ? `${dateId}-error` : undefined}
            className={[
              inputBaseClass,
              touched.date && errors.date
                ? 'border-danger focus:border-danger focus:ring-danger/30'
                : 'border-line focus:border-brand focus:ring-brand/30',
            ].join(' ')}
          />
          {touched.date && errors.date ? (
            <p id={`${dateId}-error`} className="mt-1.5 text-xs text-danger">
              {errors.date}
            </p>
          ) : null}
        </div>
      </div>

      {/* Category */}
      <div>
        <label htmlFor={categoryId} className="block text-xs font-medium text-muted mb-1.5">
          Category <span className="text-danger">*</span>
        </label>
        <select
          id={categoryId}
          disabled={submitting}
          value={values.category}
          onChange={(e) => updateField('category', e.target.value)}
          onBlur={() => handleBlur('category')}
          aria-invalid={Boolean(touched.category && errors.category)}
          className={[
            inputBaseClass,
            'cursor-pointer',
            touched.category && errors.category
              ? 'border-danger focus:border-danger focus:ring-danger/30'
              : 'border-line focus:border-brand focus:ring-brand/30',
          ].join(' ')}
        >
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat} className="bg-surface text-ink">
              {cat}
            </option>
          ))}
        </select>
        {touched.category && errors.category ? (
          <p className="mt-1.5 text-xs text-danger">{errors.category}</p>
        ) : null}
      </div>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor={descriptionId} className="text-xs font-medium text-muted">
            Description (Optional)
          </label>
          <span className="text-[11px] text-muted">{values.description.length}/300</span>
        </div>
        <textarea
          id={descriptionId}
          rows={3}
          disabled={submitting}
          value={values.description}
          onChange={(e) => updateField('description', e.target.value)}
          onBlur={() => handleBlur('description')}
          placeholder="Add optional notes or merchant details..."
          aria-invalid={Boolean(touched.description && errors.description)}
          className={[
            'w-full rounded-xl border bg-elevated/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/75 transition-colors focus:outline-none focus:ring-2 disabled:opacity-60',
            touched.description && errors.description
              ? 'border-danger focus:border-danger focus:ring-danger/30'
              : 'border-line focus:border-brand focus:ring-brand/30',
          ].join(' ')}
        />
        {touched.description && errors.description ? (
          <p className="mt-1.5 text-xs text-danger">{errors.description}</p>
        ) : null}
      </div>

      {validatedPreview ? (
        <PlaceholderNotice
          variant="info"
          title="Form Validation Passed (Dashboard Quick Preview)"
          message="Create and manage persisted transactions from the Transactions page."
        />
      ) : null}

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2 border-t border-line">
        {onCancel ? (
          <Button type="button" variant="ghost" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          leftIcon={RotateCcw}
          disabled={submitting}
          onClick={handleReset}
        >
          Reset
        </Button>
        <Button type="submit" leftIcon={CheckCircle2} disabled={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
