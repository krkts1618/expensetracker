import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import Badge from '../common/Badge';
import ProgressBar from '../common/ProgressBar';

const STATUS_META = {
  healthy: {
    border: 'border-success/30',
    badgeVariant: 'success',
    badgeLabel: 'On Track (UI State)',
    progressVariant: 'success',
    Icon: CheckCircle2,
    iconColor: 'text-success',
  },
  warning: {
    border: 'border-warning/40',
    badgeVariant: 'warning',
    badgeLabel: 'Approaching Limit (UI State)',
    progressVariant: 'warning',
    Icon: AlertCircle,
    iconColor: 'text-warning',
  },
  exceeded: {
    border: 'border-danger/40',
    badgeVariant: 'danger',
    badgeLabel: 'Budget Exceeded (UI State)',
    progressVariant: 'danger',
    Icon: ShieldAlert,
    iconColor: 'text-danger',
  },
};

export default function CategoryBudgetCard({
  category,
  status = 'healthy',
  percentPreview = 0,
  description = '',
}) {
  const meta = STATUS_META[status] || STATUS_META.healthy;
  const { Icon } = meta;

  return (
    <article
      className={[
        'rounded-2xl border bg-surface p-5 shadow-card space-y-4',
        meta.border,
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className={['w-5 h-5 shrink-0', meta.iconColor].join(' ')} aria-hidden="true" />
          <h4 className="truncate text-sm font-semibold text-ink">{category}</h4>
        </div>
        <Badge variant={meta.badgeVariant}>{meta.badgeLabel}</Badge>
      </div>

      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-muted">Spent / Limit</span>
        <span className="font-medium text-ink tabular-nums-financial">-- / --</span>
      </div>

      <div className="space-y-1.5">
        <ProgressBar
          value={percentPreview}
          variant={meta.progressVariant}
          size="sm"
          ariaLabel={`${category} visual state bar`}
        />
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span>Visual state demo: {percentPreview}%</span>
          <span>Static UI Preview</span>
        </div>
      </div>

      {description ? (
        <p className="text-xs text-muted leading-relaxed">{description}</p>
      ) : null}
    </article>
  );
}
