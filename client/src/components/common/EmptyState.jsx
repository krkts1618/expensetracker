import { Inbox } from 'lucide-react';
import Badge from './Badge';

export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  badgeText = '',
  action = null,
  secondaryAction = null,
  compact = false,
  className = '',
}) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-line bg-elevated/25',
        compact ? 'px-4 py-8' : 'px-6 py-12',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-elevated text-muted">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>

      {badgeText ? (
        <div className="mb-2">
          <Badge variant="outline">{badgeText}</Badge>
        </div>
      ) : null}

      <h3 className="text-sm sm:text-base font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-xs sm:text-sm text-muted leading-relaxed">
          {description}
        </p>
      ) : null}

      {action || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
