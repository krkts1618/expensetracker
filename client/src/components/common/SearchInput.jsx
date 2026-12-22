import { Search, X } from 'lucide-react';

export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  shortcutHint = '',
  className = '',
  disabled = false,
}) {
  return (
    <div className={['relative flex items-center', className].filter(Boolean).join(' ')}>
      <Search
        className="pointer-events-none absolute left-3.5 w-4 h-4 text-muted"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        disabled={disabled}
        className={[
          'w-full min-h-[42px] rounded-xl border border-line bg-elevated/70 pl-10 text-sm text-ink placeholder:text-muted/80',
          value || shortcutHint ? 'pr-16' : 'pr-3.5',
          'transition-colors duration-150',
          'hover:border-line/80 focus:border-brand focus:bg-elevated focus:outline-none focus:ring-2 focus:ring-brand/30',
          'disabled:opacity-60 disabled:cursor-not-allowed',
        ].join(' ')}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      ) : shortcutHint ? (
        <span className="pointer-events-none absolute right-2.5 hidden sm:inline-flex items-center rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted">
          {shortcutHint}
        </span>
      ) : null}
    </div>
  );
}
