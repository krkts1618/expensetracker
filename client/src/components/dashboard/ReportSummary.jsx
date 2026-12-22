import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Hash,
  Scale,
  Wallet,
} from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCurrency } from '../../utils/formatters';
import FinancialSummaryCard from './FinancialSummaryCard';
import LoadingState from '../common/LoadingState';

export default function ReportSummary({
  summary = null,
  highestSpendingCategory = null,
  monthLabel = '',
  loading = false,
}) {
  const { currency } = useUI();

  if (loading) {
    return <LoadingState variant="cards" label="Loading monthly report summary..." />;
  }

  if (!summary) return null;

  const netPositive = summary.netBalance >= 0;

  return (
    <section aria-label="Monthly report metrics" className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <FinancialSummaryCard
          label="Monthly Income"
          value={formatCurrency(summary.totalIncome, currency)}
          icon={ArrowDownLeft}
          accent="success"
          subtext={`Total income in ${monthLabel}`}
        />

        <FinancialSummaryCard
          label="Monthly Expenses"
          value={formatCurrency(summary.totalExpenses, currency)}
          icon={ArrowUpRight}
          accent="danger"
          subtext={`Total expenses in ${monthLabel}`}
        />

        <FinancialSummaryCard
          featured
          label="Net Monthly Balance"
          value={formatCurrency(summary.netBalance, currency)}
          icon={Scale}
          accent={netPositive ? 'secondary' : 'danger'}
          subtext="Selected month Income minus Expenses (not bank balance)"
        />

        <FinancialSummaryCard
          label="Remaining Budget"
          value={
            summary.hasBudget
              ? formatCurrency(summary.remainingBudget, currency)
              : 'No budget set'
          }
          icon={Wallet}
          accent="primary"
          subtext={
            summary.hasBudget
              ? `Monthly limit: ${formatCurrency(summary.monthlyBudget, currency)} (${summary.budgetUsagePercentage}% used)`
              : 'No monthly budget configured for this period'
          }
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        <article className="rounded-2xl border border-line bg-surface p-5 shadow-card flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Highest Spending Category
            </p>
            <p className="mt-2 text-lg font-semibold text-ink truncate">
              {highestSpendingCategory
                ? highestSpendingCategory.category
                : 'No expenses recorded'}
            </p>
            <p className="mt-1 text-xs text-muted tabular-nums-financial">
              {highestSpendingCategory
                ? `${formatCurrency(highestSpendingCategory.total, currency)} (${highestSpendingCategory.percentage}% of monthly expenses)`
                : `No expense transactions in ${monthLabel}`}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-brand">
            <Award className="w-5 h-5" aria-hidden="true" />
          </div>
        </article>

        <article className="rounded-2xl border border-line bg-surface p-5 shadow-card flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Transaction Count
            </p>
            <p className="mt-2 text-2xl font-semibold text-ink tabular-nums-financial">
              {summary.transactionCount}
            </p>
            <p className="mt-1 text-xs text-muted">
              Income & expense entries recorded in {monthLabel}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan/30 bg-cyan/15 text-cyan">
            <Hash className="w-5 h-5" aria-hidden="true" />
          </div>
        </article>
      </div>
    </section>
  );
}
