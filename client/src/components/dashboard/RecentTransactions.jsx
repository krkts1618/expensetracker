import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  ReceiptText,
} from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCurrency, formatDisplayDate } from '../../utils/formatters';
import Badge from '../common/Badge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';

export default function RecentTransactions({
  transactions = [],
  loading = false,
  error = '',
  onRetry = null,
  onAddTransaction = null,
}) {
  const { currency } = useUI();

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-ink">Recent Transactions</h3>
            <Badge variant="outline">Latest 5</Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Your five most recent income and expense transactions.
          </p>
        </div>

        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan hover:text-cyan/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded-lg py-1"
        >
          <span>View All Transactions</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <LoadingState label="Loading recent transactions..." />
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
      ) : transactions.length === 0 ? (
        <EmptyState
          compact
          icon={ReceiptText}
          title="No transactions recorded yet"
          description="Add your first income or expense entry to see recent activity here."
          action={
            onAddTransaction ? (
              <Button size="sm" leftIcon={Plus} onClick={onAddTransaction}>
                Add Transaction
              </Button>
            ) : null
          }
        />
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-elevated/25 overflow-hidden">
          {transactions.map((item) => {
            const isIncome = item.type === 'income';
            const formatted = formatCurrency(item.amount, currency);

            return (
              <li
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-elevated/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={[
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                      isIncome
                        ? 'border-success/30 bg-success/15 text-success'
                        : 'border-danger/30 bg-danger/15 text-danger',
                    ].join(' ')}
                  >
                    {isIncome ? (
                      <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span>{item.category}</span>
                      <span aria-hidden="true">•</span>
                      <span>{formatDisplayDate(item.date)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <Badge variant={isIncome ? 'success' : 'danger'}>
                    {isIncome ? 'Income' : 'Expense'}
                  </Badge>
                  <span
                    className={[
                      'text-sm font-semibold tabular-nums-financial',
                      isIncome ? 'text-success' : 'text-ink',
                    ].join(' ')}
                  >
                    {isIncome ? `+${formatted}` : `-${formatted}`}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
