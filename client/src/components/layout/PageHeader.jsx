export default function PageHeader({
  title,
  description = '',
  badge = null,
  actions = null,
  className = '',
}) {
  return (
    <section
      className={[
        'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {badge}
        </div>
        {description ? (
          <p className="mt-1 text-sm text-muted leading-relaxed">{description}</p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      ) : null}
    </section>
  );
}
