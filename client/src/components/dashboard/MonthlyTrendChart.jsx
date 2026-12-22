import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, TrendingUp } from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters';
import ChartCard from './ChartCard';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';

function TrendTooltip({ active, payload, label, currency }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-xs shadow-elevated">
      <p className="font-semibold text-ink mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-ink tabular-nums-financial">
              {formatCurrency(entry.value, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MonthlyTrendChart({
  data = [],
  loading = false,
  error = '',
  onRetry = null,
  periodLabel = '',
}) {
  const { currency } = useUI();
  const hasActivity = data.some((item) => item.income > 0 || item.expenses > 0);

  return (
    <ChartCard
      title="Six-Month Income & Expense Trend"
      subtitle={
        periodLabel
          ? `Chronological cashflow trajectory ending ${periodLabel}.`
          : 'Six-month chronological trend from persisted transactions.'
      }
      badgeText="6-Month Window"
      badgeVariant="secondary"
    >
      {loading ? (
        <LoadingState variant="chart" label="Loading monthly trend chart..." />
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
      ) : !hasActivity ? (
        <EmptyState
          compact
          icon={TrendingUp}
          title="No trend history available"
          description="Record income or expense transactions over time to visualize your six-month trajectory."
        />
      ) : (
        <>
          <div className="w-full h-[260px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                <defs>
                  <linearGradient id="pwIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pwExpenseTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#263247" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: '#263247' }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => formatCompactCurrency(value, currency)}
                />
                <Tooltip content={<TrendTooltip currency={currency} />} />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#pwIncomeGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#pwExpenseTrendGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan" aria-hidden="true" />
              Monthly Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
              Monthly Expenses
            </span>
          </div>
        </>
      )}
    </ChartCard>
  );
}
