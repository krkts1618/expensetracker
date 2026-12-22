import { useEffect, useId, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { getCurrencySymbol } from '../../utils/formatters';
import { validateBudgetForm } from '../../utils/validators';
import Button from '../common/Button';

const MONTHS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export default function BudgetForm({
  mode = 'create',
  defaultMonth = 12,
  defaultYear = 2026,
  initialValues = null,
  onSubmit,
  onCancel = null,
}) {
  const { currency } = useUI();
  const currencySymbol = getCurrencySymbol(currency);

  const [values, setValues] = useState(() => ({
    month: String(initialValues?.month ?? defaultMonth),
    year: String(initialValues?.year ?? defaultYear),
    monthlyLimit:
      initialValues?.monthlyLimit !== undefined
        ? String(initialValues.monthlyLimit)
        : '',
  }));
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    setValues({
      month: String(initialValues?.month ?? defaultMonth),
      year: String(initialValues?.year ?? defaultYear),
      monthlyLimit:
        initialValues?.monthlyLimit !== undefined
          ? String(initialValues.monthlyLimit)
          : '',
    });
    setTouched({});
    setErrors({});
    setApiError('');
  }, [initialValues, defaultMonth, defaultYear]);

  const monthId = useId();
  const yearId = useId();
  const limitId = useId();

  const updateField = (field, nextValue) => {
    setApiError('');
    const updated = { ...values, [field]: nextValue };
    setValues(updated);
    if (touched[field]) {
      setErrors(validateBudgetForm(updated));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');
    setTouched({ month: true, year: true, monthlyLimit: true });

    const nextErrors = validateBudgetForm(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        month: Number.parseInt(values.month, 10),
        year: Number.parseInt(values.year, 10),
        monthlyLimit: Number(values.monthlyLimit),
      });
    } catch (err) {
      const fieldMsg = err.errors?.[0]?.message;
      setApiError(fieldMsg || err.message || 'Unable to save monthly budget.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    'w-full min-h-[42px] rounded-xl border bg-elevated/70 px-3.5 py-2 text-sm text-ink placeholder:text-muted/75 focus:outline-none focus:ring-2 disabled:opacity-60';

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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor={monthId} className="block text-xs font-medium text-muted mb-1.5">
            Month <span className="text-danger">*</span>
          </label>
          <select
            id={monthId}
            disabled={submitting || mode === 'edit'}
            value={values.month}
            onChange={(e) => updateField('month', e.target.value)}
            className={[inputBase, 'border-line focus:border-brand focus:ring-brand/30 cursor-pointer'].join(' ')}
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value} className="bg-surface text-ink">
                {m.label}
              </option>
            ))}
          </select>
          {touched.month && errors.month ? (
            <p className="mt-1.5 text-xs text-danger">{errors.month}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor={yearId} className="block text-xs font-medium text-muted mb-1.5">
            Year <span className="text-danger">*</span>
          </label>
          <input
            id={yearId}
            type="number"
            min="2000"
            max="2100"
            disabled={submitting || mode === 'edit'}
            value={values.year}
            onChange={(e) => updateField('year', e.target.value)}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, year: true }));
              setErrors(validateBudgetForm(values));
            }}
            aria-invalid={Boolean(touched.year && errors.year)}
            className={[
              inputBase,
              'tabular-nums-financial',
              touched.year && errors.year
                ? 'border-danger focus:border-danger focus:ring-danger/30'
                : 'border-line focus:border-brand focus:ring-brand/30',
            ].join(' ')}
          />
          {touched.year && errors.year ? (
            <p className="mt-1.5 text-xs text-danger">{errors.year}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor={limitId} className="block text-xs font-medium text-muted mb-1.5">
            Monthly Limit ({currency}) <span className="text-danger">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3.5 text-sm text-muted">
              {currencySymbol}
            </span>
            <input
              id={limitId}
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              disabled={submitting}
              value={values.monthlyLimit}
              onChange={(e) => updateField('monthlyLimit', e.target.value)}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, monthlyLimit: true }));
                setErrors(validateBudgetForm(values));
              }}
              placeholder="0.00"
              aria-invalid={Boolean(touched.monthlyLimit && errors.monthlyLimit)}
              className={[
                inputBase,
                'pl-9 tabular-nums-financial',
                touched.monthlyLimit && errors.monthlyLimit
                  ? 'border-danger focus:border-danger focus:ring-danger/30'
                  : 'border-line focus:border-brand focus:ring-brand/30',
              ].join(' ')}
            />
          </div>
          {touched.monthlyLimit && errors.monthlyLimit ? (
            <p className="mt-1.5 text-xs text-danger">{errors.monthlyLimit}</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-line">
        {onCancel ? (
          <Button type="button" variant="ghost" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" leftIcon={CheckCircle2} disabled={submitting}>
          {submitting
            ? mode === 'edit'
              ? 'Updating...'
              : 'Creating...'
            : mode === 'edit'
              ? 'Save Budget Limit'
              : 'Create Monthly Budget'}
        </Button>
      </div>
    </form>
  );
}
