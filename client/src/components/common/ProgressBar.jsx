const FILL_COLORS = {
  primary: 'bg-brand',
  secondary: 'bg-cyan',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  muted: 'bg-muted/50',
};

const TRACK_HEIGHTS = {
  sm: 'h-1.5',
  md: 'h-2.5',
};

export default function ProgressBar({
  value = 0,
  max = 100,
  variant = 'primary',
  size = 'md',
  ariaLabel = 'Progress',
  className = '',
}) {
  const safeMax = max > 0 ? max : 100;
  const percentage = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));
  const fillColor = FILL_COLORS[variant] || FILL_COLORS.primary;
  const heightClass = TRACK_HEIGHTS[size] || TRACK_HEIGHTS.md;

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={percentage}
      aria-valuemin={0}
      aria-valuemax={100}
      className={[
        'w-full overflow-hidden rounded-full bg-elevated border border-line/70',
        heightClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        style={{ width: `${percentage}%` }}
        className={['h-full rounded-full transition-all duration-300', fillColor].join(' ')}
      />
    </div>
  );
}
