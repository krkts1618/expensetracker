import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { SAMPLE_MONTHLY_CASHFLOW } from '../../constants/finance';
import { useUI } from '../../hooks/useUI';
import { getCurrencySymbol } from '../../utils/formatters';
import ChartCard from './ChartCard';
import EmptyState from '../common/EmptyState';

function CashflowTooltip({ active, payload, label, currencySymbol }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-xs shadow-elevated">
      <p className="font-semibold text-ink mb-1.5">{label} (Sample Data)</p>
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
              {currencySymbol}
              {Number(entry.value).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MonthlyCashflowChart() {
  const { currency } = useUI();
  const currencySymbol = getCurrencySymbol(currency);
  const [showEmptyPreview, setShowEmptyPreview] = useState(false);

  return (
    <ChartCard
      title="Monthly Income vs Expenses"
      subtitle="Illustrative cashflow comparison preview. Real analytics populate from connected ledger data in Phase 5."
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
          icon={BarChart3}
          title="No cashflow metrics available"
          description="Income and expense comparisons will appear here once transactions are persisted via the Phase 2–4 backend."
        />
      ) : (
        <>
          <div className="w-full h-[260px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={SAMPLE_MONTHLY_CASHFLOW}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#263247" vertical={false} />
                <XAxis
                  dataKey="month"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: '#263247' }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${currencySymbol}${value / 1000}k`}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                  content={<CashflowTooltip currencySymbol={currencySymbol} />}
                />
                <Bar
                  dataKey="income"
                  name="Sample Income"
                  fill="#22D3EE"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="expense"
                  name="Sample Expenses"
                  fill="#8B5CF6"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-cyan" aria-hidden="true" />
                Sample Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden="true" />
                Sample Expenses
              </span>
            </div>
            <span className="text-[11px] text-muted/80">Demo chart data only</span>
          </div>
        </>
      )}
    </ChartCard>
  );
}
