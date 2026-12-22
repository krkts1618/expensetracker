import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCurrency } from '../../utils/formatters';
import Badge from '../common/Badge';
import Button from '../common/Button';
import ProgressBar from '../common/ProgressBar';

const STATUS_META = {
  healthy: {
    badgeVariant: 'success',
    badgeLabel: 'Healthy',
    progressVariant: 'success',
    border: 'border-success/30',
    Icon: CheckCircle2,
  },
  warning: {
    badgeVariant: 'warning',
    badgeLabel: 'Warning (80%+)',
    progressVariant: 'warning',
    border: 'border-warning/40',
    Icon: AlertTriangle,
  },
  exceeded: {
    badgeVariant: 'danger',
    badgeLabel: 'Exceeded (100%+)',
    progressVariant: 'danger',
    border: 'border-danger/45',
    Icon: ShieldAlert,
  },
};

export default function BudgetUsageCard({ summary = null, monthLabel = '' }) {
  const { currency } = useUI();

  if (!summary?.hasBudget) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-elevated text-muted">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink">Budget Usage Progress</h3>
              <p className="mt-1 text-xs sm:text-sm text-muted">
                No monthly budget configured for {monthLabel}.
              </p>
            </div>
          </div>
          <Badge variant="outline">Unconfigured</Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line bg-elevated/30 p-4 text-xs text-muted">
          <span>
            Expenses tracked so far:{' '}
            <strong className="text-ink tabular-nums-financial">
              {formatCurrency(summary?.totalExpenses ?? 0, currency)}
            </strong>
          </span>
          <Button as={Link} to="/budgets" size="sm" variant="secondary" rightIcon={ArrowRight}>
            Configure Budget
          </Button>
        </div>
      </section>
    );
  }

  const meta = STATUS_META[summary.budgetStatus] || STATUS_META.healthy;
  const { Icon } = meta;

  return (
    <section
      className={[
        'rounded-2xl border bg-surface p-5 sm:p-6 shadow-card space-y-4',
        meta.border,
      ].join(' ')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-brand">
            <Wallet className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-ink">Budget Usage Progress</h3>
              <Badge variant={meta.badgeVariant} icon={Icon}>
                {meta.badgeLabel}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted">
              {monthLabel} • Only expense transactions count toward budget limits.
            </p>
          </div>
        </div>

        <Link
          to="/budgets"
          className="inline-flex items-center gap-1 text-xs font-medium text-cyan hover:text-cyan/80"
        >
          <span>Manage Budget</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-line bg-elevated/35 p-3">
          <span className="text-muted block">Limit</span>
          <span className="mt-1 block font-semibold text-ink tabular-nums-financial">
            {formatCurrency(summary.monthlyBudget, currency)}
          </span>
        </div>
        <div className="rounded-xl border border-line bg-elevated/35 p-3">
          <span className="text-muted block">Spent</span>
          <span className="mt-1 block font-semibold text-ink tabular-nums-financial">
            {formatCurrency(summary.totalExpenses, currency)}
          </span>
        </div>
        <div className="rounded-xl border border-line bg-elevated/35 p-3">
          <span className="text-muted block">Remaining</span>
          <span
            className={[
              'mt-1 block font-semibold tabular-nums-financial',
              summary.remainingBudget < 0 ? 'text-danger' : 'text-success',
            ].join(' ')}
          >
            {formatCurrency(summary.remainingBudget, currency)}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">Utilization</span>
          <span className="font-semibold text-ink tabular-nums-financial">
            {summary.budgetUsagePercentage}%
          </span>
        </div>
        <ProgressBar
          value={Math.min(100, summary.budgetUsagePercentage)}
          variant={meta.progressVariant}
          ariaLabel={`${monthLabel} budget usage`}
        />
      </div>
    </section>
  );
}
