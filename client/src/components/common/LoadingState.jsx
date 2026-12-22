import { Loader2 } from 'lucide-react';

export default function LoadingState({
  variant = 'spinner',
  label = 'Loading view...',
  className = '',
}) {
  if (variant === 'cards') {
    return (
      <div
        aria-busy="true"
        aria-label={label}
        className={['grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4', className]
          .filter(Boolean)
          .join(' ')}
      >
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-32 rounded-2xl border border-line bg-surface p-5 animate-pulse"
          >
            <div className="h-4 w-24 rounded bg-elevated" />
            <div className="mt-4 h-7 w-28 rounded bg-elevated" />
            <div className="mt-4 h-3 w-36 rounded bg-elevated/70" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'chart') {
    return (
      <div
        aria-busy="true"
        aria-label={label}
        className={[
          'h-[280px] rounded-2xl border border-line bg-surface p-5 flex flex-col justify-between animate-pulse',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className="h-4 w-40 rounded bg-elevated" />
        <div className="flex items-end gap-3 h-44 pt-4">
          {[45, 70, 55, 85, 65, 78].map((height, index) => (
            <div
              key={index}
              style={{ height: `${height}%` }}
              className="flex-1 rounded-t-lg bg-elevated/80"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex flex-col items-center justify-center gap-3 py-12 text-muted',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Loader2 className="w-6 h-6 animate-spin text-brand" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
