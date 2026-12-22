import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertCircle, PieChart as PieChartIcon } from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCurrency } from '../../utils/formatters';
import ChartCard from './ChartCard';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';

const CATEGORY_COLORS = [
  '#8B5CF6',
  '#22D3EE',
  '#22C55E',
  '#F59E0B',
  '#EC4899',
  '#6366F1',
  '#14B8A6',
  '#F97316',
  '#A855F7',
  '#64748B',
];

function CategoryTooltip({ active, payload, currency }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-xs shadow-elevated">
      <p className="font-semibold text-ink">{item.category}</p>
      <p className="mt-1 text-muted tabular-nums-financial">
        {formatCurrency(item.total, currency)} ({item.percentage}%)
      </p>
    </div>
  );
}

export default function CategoryPieChart({
  categories = [],
  loading = false,
  error = '',
  onRetry = null,
  monthLabel = '',
}) {
  const { currency } = useUI();

  return (
    <ChartCard
      title="Category Spending Distribution"
      subtitle={
        monthLabel
          ? `Expense distribution across categories for ${monthLabel}.`
          : 'Expense share by category.'
      }
      badgeText="Live Data"
      badgeVariant="secondary"
    >
      {loading ? (
        <LoadingState variant="chart" label="Loading category spending chart..." />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 p-4 text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2 text-ink">
            <AlertCircle className="w-4 h-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {onRetry ? (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          compact
          icon={PieChartIcon}
          title="No expenses for this month"
          description="Category spending shares will appear once you record expense transactions in this period."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-6 h-[220px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke="#151D2E"
                  strokeWidth={2}
                >
                  {categories.map((entry, index) => (
                    <Cell
                      key={entry.category}
                      fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CategoryTooltip currency={currency} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="sm:col-span-6 space-y-2" aria-label="Category spending breakdown">
            {categories.map((item, index) => (
              <li
                key={item.category}
                className="flex items-center justify-between gap-3 rounded-xl border border-line/60 bg-elevated/35 px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-ink">{item.category}</span>
                </span>
                <span className="shrink-0 font-medium text-muted tabular-nums-financial">
                  {formatCurrency(item.total, currency)} ({item.percentage}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
