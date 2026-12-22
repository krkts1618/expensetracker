import { AlertCircle, Layers } from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCurrency } from '../../utils/formatters';
import Badge from '../common/Badge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';
import ProgressBar from '../common/ProgressBar';

export default function CategoryBreakdown({
  categories = [],
  totalExpenses = 0,
  loading = false,
  error = '',
  onRetry = null,
  monthLabel = '',
}) {
  const { currency } = useUI();

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
        <div>
          <h3 className="text-base font-semibold text-ink">Category Breakdown</h3>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Expense totals sorted highest to lowest for {monthLabel}.
          </p>
        </div>
        <Badge variant="outline">
          Total: {formatCurrency(totalExpenses, currency)}
        </Badge>
      </div>

      {loading ? (
        <LoadingState label="Loading category breakdown..." />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 p-4 text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2 text-ink">
            <AlertCircle className="w-4 h-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {onRetry ? (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          compact
          icon={Layers}
          title="No category expenses recorded"
          description="Category spending percentages will populate once expenses exist in the selected month."
        />
      ) : (
        <ul className="space-y-3.5" aria-label="Category expense breakdown">
          {categories.map((item, index) => (
            <li
              key={item.category}
              className="rounded-xl border border-line/70 bg-elevated/35 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-elevated text-[11px] font-semibold text-muted">
                    {index + 1}
                  </span>
                  <span className="truncate font-medium text-ink">{item.category}</span>
                </div>
                <div className="shrink-0 text-right tabular-nums-financial">
                  <span className="font-semibold text-ink">
                    {formatCurrency(item.total, currency)}
                  </span>
                  <span className="ml-2 text-xs text-muted">({item.percentage}%)</span>
                </div>
              </div>
              <ProgressBar
                value={item.percentage}
                variant={index === 0 ? 'primary' : 'secondary'}
                size="sm"
                ariaLabel={`${item.category} spending share`}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
