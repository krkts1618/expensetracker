import { Info } from 'lucide-react';

const STYLES = {
  info: 'border-cyan/30 bg-cyan/10 text-ink',
  warning: 'border-warning/30 bg-warning/10 text-ink',
  neutral: 'border-line bg-elevated/60 text-ink',
};

const ICON_COLORS = {
  info: 'text-cyan',
  warning: 'text-warning',
  neutral: 'text-brand',
};

export default function PlaceholderNotice({
  title = '',
  message,
  variant = 'info',
  className = '',
}) {
  const containerStyle = STYLES[variant] || STYLES.info;
  const iconColor = ICON_COLORS[variant] || ICON_COLORS.info;

  return (
    <div
      role="status"
      className={[
        'flex items-start gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm',
        containerStyle,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Info className={['w-4 h-4 mt-0.5 shrink-0', iconColor].join(' ')} aria-hidden="true" />
      <div className="min-w-0 leading-relaxed">
        {title ? <p className="font-medium text-ink">{title}</p> : null}
        <p className="text-muted">{message}</p>
      </div>
    </div>
  );
}
