const BADGE_VARIANTS = {
  default: 'bg-elevated text-muted border-line',
  primary: 'bg-brand/15 text-brand border-brand/30',
  secondary: 'bg-cyan/15 text-cyan border-cyan/30',
  success: 'bg-success/15 text-success border-success/30',
  warning: 'bg-warning/15 text-warning border-warning/30',
  danger: 'bg-danger/15 text-danger border-danger/30',
  outline: 'bg-transparent text-muted border-line',
};

export default function Badge({
  children,
  variant = 'default',
  icon: Icon = null,
  className = '',
}) {
  const style = BADGE_VARIANTS[variant] || BADGE_VARIANTS.default;

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap',
        style,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {Icon ? <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
