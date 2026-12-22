import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export default function FilterDropdown({
  label = '',
  value,
  onChange,
  options = [],
  icon: Icon = null,
  ariaLabel = '',
  className = '',
  disabled = false,
}) {
  const selectId = useId();

  return (
    <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      {label ? (
        <label htmlFor={selectId} className="text-xs font-medium text-muted">
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {Icon ? (
          <Icon
            className="pointer-events-none absolute left-3 w-4 h-4 text-muted"
            aria-hidden="true"
          />
        ) : null}
        <select
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={ariaLabel || label || 'Filter option'}
          disabled={disabled}
          className={[
            'w-full min-h-[42px] appearance-none rounded-xl border border-line bg-elevated/70 py-2 pr-9 text-sm text-ink',
            Icon ? 'pl-9' : 'pl-3.5',
            'transition-colors duration-150 cursor-pointer',
            'hover:border-line/80 focus:border-brand focus:bg-elevated focus:outline-none focus:ring-2 focus:ring-brand/30',
            'disabled:opacity-60 disabled:cursor-not-allowed',
          ].join(' ')}
        >
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-surface text-ink"
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 w-4 h-4 text-muted"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
