import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, BarChart3 } from 'lucide-react';
import { useUI } from '../../hooks/useUI';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters';
import ChartCard from './ChartCard';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import LoadingState from '../common/LoadingState';

function CashflowTooltip({ active, payload, label, currency }) {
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

export default function IncomeExpenseChart({
  data = [],
  loading = false,
  error = '',
  onRetry = null,
  monthLabel = '',
}) {
  const { currency } = useUI();

  const hasActivity = data.some((row) => row.income > 0 || row.expenses > 0);

  return (
    <ChartCard
      title="Income vs Expenses (6-Month Trend)"
      subtitle={
        monthLabel
          ? `Six calendar months ending ${monthLabel} (UTC).`
          : 'Database-aggregated monthly income versus expenses.'
      }
      badgeText="Live Data"
      badgeVariant="primary"
    >
      {loading ? (
        <LoadingState variant="chart" label="Loading income vs expense chart..." />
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
          icon={BarChart3}
          title="No cashflow activity recorded"
          description="Add income or expense transactions to visualize your 6-month cashflow comparison."
        />
      ) : (
        <>
          <div className="w-full h-[260px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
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
                <Tooltip
                  cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                  content={<CashflowTooltip currency={currency} />}
                />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#22D3EE"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#8B5CF6"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-cyan" aria-hidden="true" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden="true" />
              Expenses
            </span>
          </div>
        </>
      )}
    </ChartCard>
  );
}
