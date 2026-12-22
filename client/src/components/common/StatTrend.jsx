import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

const TREND_STYLES = {
  up: {
    text: 'text-success bg-success/10 border-success/25',
    Icon: TrendingUp,
  },
  down: {
    text: 'text-danger bg-danger/10 border-danger/25',
    Icon: TrendingDown,
  },
  neutral: {
    text: 'text-muted bg-elevated border-line',
    Icon: Minus,
  },
};

export default function StatTrend({
  direction = 'neutral',
  label,
  illustrative = true,
  className = '',
}) {
  const config = TREND_STYLES[direction] || TREND_STYLES.neutral;
  const { Icon } = config;

  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium',
        config.text,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
      {illustrative ? (
        <span className="text-[10px] opacity-80">(Illustrative)</span>
      ) : null}
    </span>
  );
}
