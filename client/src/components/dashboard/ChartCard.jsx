import Badge from '../common/Badge';

export default function ChartCard({
  title,
  subtitle = '',
  badgeText = '',
  badgeVariant = 'secondary',
  action = null,
  children,
  className = '',
}) {
  return (
    <section
      className={[
        'min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-ink">{title}</h3>
            {badgeText ? <Badge variant={badgeVariant}>{badgeText}</Badge> : null}
          </div>
          {subtitle ? (
            <p className="mt-1 text-xs sm:text-sm text-muted leading-relaxed">{subtitle}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      <div className="min-w-0 w-full">{children}</div>
    </section>
  );
}
