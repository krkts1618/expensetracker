import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCurrency, formatDisplayDate } from '../../utils/formatters';
import Badge from '../common/Badge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';

export default function TransactionTable({
  transactions = [],
  loading = false,
  pagination = null,
  onPageChange = null,
  hasActiveFilters = false,
  onResetFilters = null,
  onAddTransaction = null,
  onEditTransaction = null,
  onDeleteTransaction = null,
}) {
  const { currency } = useUI();

  if (loading) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
        <LoadingState label="Loading transactions..." />
      </div>
    );
  }

  const isEmpty = transactions.length === 0;

  return (
    <div className="rounded-2xl border border-line bg-surface shadow-card overflow-hidden">
      {/* Desktop structured table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-elevated/45 text-[11px] font-semibold uppercase tracking-wider text-muted">
              <th scope="col" className="px-5 py-3.5">
                Transaction
              </th>
              <th scope="col" className="px-5 py-3.5">
                Category
              </th>
              <th scope="col" className="px-5 py-3.5">
                Date
              </th>
              <th scope="col" className="px-5 py-3.5">
                Type
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                Amount
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {isEmpty ? (
              <tr>
                <td colSpan={6} className="p-6">
                  <EmptyState
                    icon={Receipt}
                    badgeText={hasActiveFilters ? 'Filtered View' : 'Ledger'}
                    title={
                      hasActiveFilters
                        ? 'No matching transactions found'
                        : 'No transactions recorded yet'
                    }
                    description={
                      hasActiveFilters
                        ? 'No entries match your active search, category, date, or amount filters.'
                        : 'Create your first income or expense entry to start tracking your finances.'
                    }
                    action={
                      onAddTransaction ? (
                        <Button leftIcon={Plus} onClick={onAddTransaction}>
                          Add Transaction
                        </Button>
                      ) : null
                    }
                    secondaryAction={
                      hasActiveFilters && onResetFilters ? (
                        <Button
                          variant="secondary"
                          leftIcon={RotateCcw}
                          onClick={onResetFilters}
                        >
                          Clear Filters
                        </Button>
                      ) : null
                    }
                  />
                </td>
              </tr>
            ) : (
              transactions.map((item) => {
                const isIncome = item.type === 'income';
                const formatted = formatCurrency(item.amount, currency);

                return (
                  <tr key={item.id} className="hover:bg-elevated/35 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-ink">{item.title}</p>
                      {item.description ? (
                        <p className="mt-0.5 text-xs text-muted truncate max-w-xs">
                          {item.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant="outline">{item.category}</Badge>
                    </td>
                    <td className="px-5 py-4 text-sm text-muted tabular-nums-financial whitespace-nowrap">
                      {formatDisplayDate(item.date)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={isIncome ? 'success' : 'danger'}>
                        {isIncome ? 'Income' : 'Expense'}
                      </Badge>
                    </td>
                    <td
                      className={[
                        'px-5 py-4 text-right text-sm font-semibold tabular-nums-financial whitespace-nowrap',
                        isIncome ? 'text-success' : 'text-ink',
                      ].join(' ')}
                    >
                      {isIncome ? `+${formatted}` : `-${formatted}`}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {onEditTransaction ? (
                          <button
                            type="button"
                            onClick={() => onEditTransaction(item)}
                            aria-label={`Edit ${item.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-elevated/50 text-muted hover:text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                        {onDeleteTransaction ? (
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(item)}
                            aria-label={`Delete ${item.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/60"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile card list or responsive empty state */}
      <div className="md:hidden p-4">
        {isEmpty ? (
          <EmptyState
            compact
            icon={Receipt}
            badgeText={hasActiveFilters ? 'Filtered View' : 'Ledger'}
            title={
              hasActiveFilters
                ? 'No matching transactions found'
                : 'No transactions recorded yet'
            }
            description={
              hasActiveFilters
                ? 'No entries match your active filters.'
                : 'Create your first income or expense entry to begin tracking.'
            }
            action={
              onAddTransaction ? (
                <Button leftIcon={Plus} fullWidth onClick={onAddTransaction}>
                  Add Transaction
                </Button>
              ) : null
            }
            secondaryAction={
              hasActiveFilters && onResetFilters ? (
                <Button
                  variant="secondary"
                  leftIcon={RotateCcw}
                  fullWidth
                  onClick={onResetFilters}
                >
                  Clear Filters
                </Button>
              ) : null
            }
          />
        ) : (
          <ul className="space-y-3">
            {transactions.map((item) => {
              const isIncome = item.type === 'income';
              const formatted = formatCurrency(item.amount, currency);

              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-line bg-elevated/40 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={[
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                          isIncome ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger',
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
                        <p className="text-xs text-muted">{formatDisplayDate(item.date)}</p>
                      </div>
                    </div>
                    <span
                      className={[
                        'text-sm font-semibold tabular-nums-financial shrink-0',
                        isIncome ? 'text-success' : 'text-ink',
                      ].join(' ')}
                    >
                      {isIncome ? `+${formatted}` : `-${formatted}`}
                    </span>
                  </div>

                  {item.description ? (
                    <p className="text-xs text-muted leading-relaxed">{item.description}</p>
                  ) : null}

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-line/60">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{item.category}</Badge>
                      <Badge variant={isIncome ? 'success' : 'danger'}>
                        {isIncome ? 'Income' : 'Expense'}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {onEditTransaction ? (
                        <button
                          type="button"
                          onClick={() => onEditTransaction(item)}
                          aria-label={`Edit ${item.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                      {onDeleteTransaction ? (
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(item)}
                          aria-label={`Delete ${item.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-danger/30 bg-danger/10 text-danger"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pagination Footer */}
      {pagination && pagination.totalItems > 0 ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-line px-4 sm:px-5 py-3.5 bg-elevated/25 text-xs text-muted">
          <span>
            Showing page <strong className="text-ink">{pagination.page}</strong> of{' '}
            <strong className="text-ink">{Math.max(1, pagination.totalPages)}</strong> (
            {pagination.totalItems} {pagination.totalItems === 1 ? 'record' : 'records'})
          </span>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              leftIcon={ChevronLeft}
              disabled={!pagination.hasPrevPage || !onPageChange}
              onClick={() => onPageChange?.(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              rightIcon={ChevronRight}
              disabled={!pagination.hasNextPage || !onPageChange}
              onClick={() => onPageChange?.(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
