import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCurrency } from '../../utils/formatters';
import Badge from '../common/Badge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';
import ProgressBar from '../common/ProgressBar';

const STATUS_CONFIG = {
  healthy: {
    badgeVariant: 'success',
    badgeLabel: 'Healthy',
    progressVariant: 'success',
    border: 'border-success/30',
    Icon: CheckCircle2,
    iconColor: 'text-success',
  },
  warning: {
    badgeVariant: 'warning',
    badgeLabel: 'Warning (80%+)',
    progressVariant: 'warning',
    border: 'border-warning/40',
    Icon: AlertTriangle,
    iconColor: 'text-warning',
  },
  exceeded: {
    badgeVariant: 'danger',
    badgeLabel: 'Exceeded (100%+)',
    progressVariant: 'danger',
    border: 'border-danger/45',
    Icon: ShieldAlert,
    iconColor: 'text-danger',
  },
};

export default function BudgetProgressCard({
  monthLabel,
  budget = null,
  summary = null,
  loading = false,
  onCreateBudget = null,
  onEditBudget = null,
  onDeleteBudget = null,
}) {
  const { currency } = useUI();

  if (loading) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-card">
        <LoadingState label={`Loading ${monthLabel} budget...`} />
      </section>
    );
  }

  if (!budget || !summary?.hasBudget) {
    const trackedExpenses = summary?.totalExpenses ?? 0;

    return (
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-ink">Monthly Budget Overview</h3>
            <Badge variant="outline">{monthLabel}</Badge>
          </div>
          <span className="text-xs text-muted tabular-nums-financial">
            Expenses recorded this month:{' '}
            <strong className="text-ink">{formatCurrency(trackedExpenses, currency)}</strong>
          </span>
        </div>

        <EmptyState
          compact
          icon={Wallet}
          title={`No budget configured for ${monthLabel}`}
          description="Set a monthly spending limit to track remaining allowance and receive 80% warning and 100% exceeded indicators based on your actual expense transactions."
          action={
            onCreateBudget ? (
              <Button leftIcon={Plus} onClick={onCreateBudget}>
                Set Monthly Budget
              </Button>
            ) : null
          }
        />
      </section>
    );
  }

  const statusMeta = STATUS_CONFIG[summary.status] || STATUS_CONFIG.healthy;
  const { Icon } = statusMeta;
  const remainingIsNegative = summary.remainingBudget < 0;

  return (
    <section
      className={[
        'rounded-2xl border bg-surface p-5 sm:p-6 shadow-card space-y-5',
        statusMeta.border,
      ].join(' ')}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-brand">
            <Wallet className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-ink">Monthly Budget Overview</h3>
              <Badge variant="outline">{monthLabel}</Badge>
              <Badge variant={statusMeta.badgeVariant} icon={Icon}>
                {statusMeta.badgeLabel}
              </Badge>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-muted">
              Calculated directly from your persisted expense transactions (income excluded).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onEditBudget ? (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={Pencil}
              onClick={() => onEditBudget(budget)}
            >
              Edit Limit
            </Button>
          ) : null}
          {onDeleteBudget ? (
            <Button
              size="sm"
              variant="danger"
              leftIcon={Trash2}
              onClick={() => onDeleteBudget(budget)}
            >
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      {/* Warning / Exceeded Status Callouts */}
      {summary.status === 'warning' ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-xs sm:text-sm text-ink"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <span>
            You have used <strong>{summary.budgetUsagePercentage}%</strong> of your {monthLabel}{' '}
            budget. Consider slowing non-essential spending.
          </span>
        </div>
      ) : null}

      {summary.status === 'exceeded' ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/45 bg-danger/10 px-4 py-3 text-xs sm:text-sm text-ink"
        >
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <span>
            Budget exceeded at <strong>{summary.budgetUsagePercentage}%</strong> utilization. Your
            expenses exceed the {monthLabel} limit by{' '}
            <strong>{formatCurrency(Math.abs(summary.remainingBudget), currency)}</strong>.
          </span>
        </div>
      ) : null}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-line bg-elevated/40 p-4">
          <p className="text-xs text-muted">Monthly Limit</p>
          <p className="mt-1.5 text-xl font-semibold text-ink tabular-nums-financial">
            {formatCurrency(summary.monthlyLimit, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-line bg-elevated/40 p-4">
          <p className="text-xs text-muted">Total Expenses</p>
          <p className="mt-1.5 text-xl font-semibold text-ink tabular-nums-financial">
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-line bg-elevated/40 p-4">
          <p className="text-xs text-muted">Remaining Budget</p>
          <p
            className={[
              'mt-1.5 text-xl font-semibold tabular-nums-financial',
              remainingIsNegative ? 'text-danger' : 'text-success',
            ].join(' ')}
          >
            {formatCurrency(summary.remainingBudget, currency)}
          </p>
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">Monthly budget utilization</span>
          <span className="font-semibold text-ink tabular-nums-financial">
            {summary.budgetUsagePercentage}%
          </span>
        </div>
        <ProgressBar
          value={Math.min(100, summary.budgetUsagePercentage)}
          variant={statusMeta.progressVariant}
          ariaLabel={`${monthLabel} budget utilization`}
        />
      </div>
    </section>
  );
}
