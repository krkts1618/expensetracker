import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { SAMPLE_CATEGORY_SPENDING } from '../../constants/finance';
import { useUI } from '../../hooks/useUI';
import { getCurrencySymbol } from '../../utils/formatters';
import ChartCard from './ChartCard';
import EmptyState from '../common/EmptyState';

function CategoryTooltip({ active, payload, currencySymbol }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];

  return (
    <div className="rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-xs shadow-elevated">
      <p className="font-semibold text-ink">{item.name}</p>
      <p className="mt-1 text-muted tabular-nums-financial">
        Sample: {currencySymbol}
        {Number(item.value).toLocaleString()}
      </p>
    </div>
  );
}

export default function CategorySpendingChart() {
  const { currency } = useUI();
  const currencySymbol = getCurrencySymbol(currency);
  const [showEmptyPreview, setShowEmptyPreview] = useState(false);

  return (
    <ChartCard
      title="Category Spending Distribution"
      subtitle="Illustrative category breakdown preview. Not derived from personal user records."
      badgeText={showEmptyPreview ? 'Empty State' : 'Sample Data • Illustrative Only'}
      badgeVariant={showEmptyPreview ? 'outline' : 'secondary'}
      action={
        <button
          type="button"
          onClick={() => setShowEmptyPreview((prev) => !prev)}
          className="text-xs font-medium text-muted hover:text-ink rounded-lg border border-line bg-elevated/50 px-2.5 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          {showEmptyPreview ? 'Show Sample Preview' : 'Preview Empty State'}
        </button>
      }
    >
      {showEmptyPreview ? (
        <EmptyState
          compact
          icon={PieChartIcon}
          title="No category distribution yet"
          description="Category spending proportions will render automatically once expense entries are recorded."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-6 h-[220px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={SAMPLE_CATEGORY_SPENDING}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="#151D2E"
                  strokeWidth={2}
                >
                  {SAMPLE_CATEGORY_SPENDING.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CategoryTooltip currencySymbol={currencySymbol} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="sm:col-span-6 space-y-2.5" aria-label="Sample category breakdown legend">
            {SAMPLE_CATEGORY_SPENDING.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-3 rounded-xl border border-line/60 bg-elevated/35 px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-ink">{item.name}</span>
                </span>
                <span className="shrink-0 font-medium text-muted tabular-nums-financial">
                  {currencySymbol}
                  {item.value.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
