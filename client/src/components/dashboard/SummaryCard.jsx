import StatTrend from '../common/StatTrend';

const ACCENT_STYLES = {
  primary: {
    iconWrap: 'bg-brand/15 text-brand border-brand/30',
    cardAccent: 'border-brand/35',
  },
  success: {
    iconWrap: 'bg-success/15 text-success border-success/30',
    cardAccent: 'border-line',
  },
  danger: {
    iconWrap: 'bg-danger/15 text-danger border-danger/30',
    cardAccent: 'border-line',
  },
  secondary: {
    iconWrap: 'bg-cyan/15 text-cyan border-cyan/30',
    cardAccent: 'border-line',
  },
};

export default function SummaryCard({
  label,
  value = '--',
  subtext = '',
  icon: Icon,
  accent = 'primary',
  featured = false,
  trend = null,
  footer = null,
  className = '',
}) {
  const styles = ACCENT_STYLES[accent] || ACCENT_STYLES.primary;

  return (
    <article
      className={[
        'rounded-2xl border bg-surface p-5 shadow-card transition-colors duration-150 hover:bg-elevated/40',
        featured ? styles.cardAccent : 'border-line',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {label}
          </p>
          <p className="mt-2.5 text-2xl sm:text-[26px] font-semibold tracking-tight text-ink tabular-nums-financial">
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

      {trend ? (
        <div className="mt-3">
          <StatTrend
            direction={trend.direction}
            label={trend.label}
            illustrative={trend.illustrative ?? true}
          />
        </div>
      ) : null}

      {subtext ? <p className="mt-2.5 text-xs text-muted leading-relaxed">{subtext}</p> : null}

      {footer ? <div className="mt-3.5">{footer}</div> : null}
    </article>
  );
}
