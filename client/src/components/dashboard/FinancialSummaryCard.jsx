import Badge from '../common/Badge';

const ACCENT_STYLES = {
  primary: {
    iconWrap: 'bg-brand/15 text-brand border-brand/30',
    cardBorder: 'border-brand/35',
  },
  success: {
    iconWrap: 'bg-success/15 text-success border-success/30',
    cardBorder: 'border-line',
  },
  danger: {
    iconWrap: 'bg-danger/15 text-danger border-danger/30',
    cardBorder: 'border-line',
  },
  secondary: {
    iconWrap: 'bg-cyan/15 text-cyan border-cyan/30',
    cardBorder: 'border-line',
  },
};

export default function FinancialSummaryCard({
  label,
  value = '--',
  subtext = '',
  icon: Icon = null,
  accent = 'primary',
  featured = false,
  badgeText = '',
  badgeVariant = 'outline',
  footer = null,
  className = '',
}) {
  const styles = ACCENT_STYLES[accent] || ACCENT_STYLES.primary;

  return (
    <article
      className={[
        'rounded-2xl border bg-surface p-5 shadow-card transition-colors duration-150 hover:bg-elevated/35',
        featured ? styles.cardBorder : 'border-line',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              {label}
            </p>
            {badgeText ? <Badge variant={badgeVariant}>{badgeText}</Badge> : null}
          </div>
          <p className="mt-2.5 text-2xl sm:text-[26px] font-semibold tracking-tight text-ink tabular-nums-financial truncate">
            {value}
          </p>
        </div>

        {Icon ? (
          <div
            className={[
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
              styles.iconWrap,
            ].join(' ')}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        ) : null}
      </div>

      {subtext ? (
        <p className="mt-2.5 text-xs text-muted leading-relaxed">{subtext}</p>
      ) : null}

      {footer ? <div className="mt-3.5">{footer}</div> : null}
    </article>
  );
}
