const VARIANT_CLASSES = {
  primary:
    'bg-brand text-ink hover:bg-brand/90 active:bg-brand/80 border border-brand/50 shadow-sm',
  secondary:
    'bg-elevated text-ink hover:bg-elevated/80 active:bg-elevated/70 border border-line',
  outline:
    'bg-transparent text-ink hover:bg-elevated/60 active:bg-elevated border border-line',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-elevated/50 active:bg-elevated border border-transparent',
  danger:
    'bg-danger/15 text-danger hover:bg-danger/25 active:bg-danger/30 border border-danger/30',
};

const SIZE_CLASSES = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'min-h-[42px] px-4 py-2 text-sm gap-2 rounded-xl',
  lg: 'min-h-[46px] px-5 py-2.5 text-sm gap-2 rounded-xl',
};

export default function Button({
  as: Component = 'button',
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  leftIcon: LeftIcon = null,
  rightIcon: RightIcon = null,
  fullWidth = false,
  disabled = false,
  className = '',
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const componentProps =
    Component === 'button' ? { type, disabled } : disabled ? { 'aria-disabled': true } : {};

  return (
    <Component
      {...componentProps}
      className={[
        'inline-flex items-center justify-center font-medium transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClass,
        sizeClass,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {LeftIcon ? <LeftIcon className="w-4 h-4 shrink-0" aria-hidden="true" /> : null}
      <span>{children}</span>
      {RightIcon ? <RightIcon className="w-4 h-4 shrink-0" aria-hidden="true" /> : null}
    </Component>
  );
}
