import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Calendar,
  PiggyBank,
  Plus,
  Scale,
} from 'lucide-react';
import { fetchDashboardAnalytics } from '../services/analyticsService';
import { createTransaction } from '../services/transactionService';
import { useAuth } from '../hooks/useAuth';
import { useUI } from '../hooks/useUI';
import {
  formatCurrency,
  formatMonthYearLabel,
  getFirstName,
  getTimeGreeting,
} from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import FilterDropdown from '../components/common/FilterDropdown';
import Modal from '../components/common/Modal';
import LoadingState from '../components/common/LoadingState';
import FinancialSummaryCard from '../components/dashboard/FinancialSummaryCard';
import IncomeExpenseChart from '../components/dashboard/IncomeExpenseChart';
import CategoryPieChart from '../components/dashboard/CategoryPieChart';
import BudgetUsageCard from '../components/dashboard/BudgetUsageCard';
import RecentTransactions from '../components/dashboard/RecentTransactions';
import TransactionForm from '../components/dashboard/TransactionForm';

const MONTH_CHOICES = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const YEAR_CHOICES = ['2024', '2025', '2026', '2027', '2028'].map((yr) => ({
  value: yr,
  label: yr,
}));

export default function DashboardPage() {
  const { user } = useAuth();
  const { selectedMonth, setSelectedMonth, currency } = useUI();

  const [yearNum, monthNum] = useMemo(() => {
    const [yrStr, moStr] = String(selectedMonth || '2026-12').split('-');
    return [Number.parseInt(yrStr, 10) || 2026, Number.parseInt(moStr, 10) || 12];
  }, [selectedMonth]);

  const periodLabel = useMemo(
    () => formatMonthYearLabel(monthNum, yearNum),
    [monthNum, yearNum]
  );

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchDashboardAnalytics(monthNum, yearNum);
      setAnalytics(data);
    } catch (err) {
      setLoadError(err.message || 'Unable to load dashboard analytics.');
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  }, [monthNum, yearNum]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleMonthChange = (nextMonth) => {
    setSelectedMonth(`${yearNum}-${String(nextMonth).padStart(2, '0')}`);
  };

  const handleYearChange = (nextYear) => {
    setSelectedMonth(`${nextYear}-${String(monthNum).padStart(2, '0')}`);
  };

  const handleQuickAddTransaction = async (payload) => {
    await createTransaction(payload);
    setIsAddModalOpen(false);
    await loadDashboard();
  };

  const greeting = getTimeGreeting();
  const firstName = getFirstName(user?.name);
  const summary = analytics?.summary;
  const highestCategory = analytics?.highestSpendingCategory;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}${firstName ? `, ${firstName}` : ''}`}
        description={`Financial overview for ${periodLabel} (${currency}). All metrics reflect live persisted transactions.`}
        badge={<Badge variant="primary">Live Analytics</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <FilterDropdown
              value={String(monthNum)}
              onChange={handleMonthChange}
              options={MONTH_CHOICES}
              icon={Calendar}
              ariaLabel="Select dashboard month"
              className="flex-1 sm:w-36"
            />
            <FilterDropdown
              value={String(yearNum)}
              onChange={handleYearChange}
              options={YEAR_CHOICES}
              ariaLabel="Select dashboard year"
              className="w-28"
            />
            <Button
              leftIcon={Plus}
              onClick={() => setIsAddModalOpen(true)}
              className="w-full sm:w-auto"
            >
              Add Transaction
            </Button>
          </div>
        }
      />

      {loadError ? (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-5 text-sm text-ink"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load financial dashboard</p>
              <p className="mt-0.5 text-xs text-muted">{loadError}</p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={loadDashboard}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* Summary KPI Grid */}
      {loading ? (
        <LoadingState variant="cards" label="Loading dashboard summary..." />
      ) : !loadError && summary ? (
        <section aria-label="Monthly financial summary">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            <FinancialSummaryCard
              label="Monthly Income"
              value={formatCurrency(summary.totalIncome, currency)}
              icon={ArrowDownLeft}
              accent="success"
              subtext={`Income recorded in ${periodLabel}`}
            />

            <FinancialSummaryCard
              label="Monthly Expenses"
              value={formatCurrency(summary.totalExpenses, currency)}
              icon={ArrowUpRight}
              accent="danger"
              subtext={`Expenses recorded in ${periodLabel}`}
            />

            <FinancialSummaryCard
              featured
              label="Available Balance"
              value={formatCurrency(summary.availableBalance, currency)}
              icon={Scale}
              accent={summary.availableBalance >= 0 ? 'primary' : 'danger'}
              subtext="Selected month net balance (Income − Expenses, not bank balance)"
            />

            <FinancialSummaryCard
              label="Remaining Budget"
              value={
                summary.hasBudget
                  ? formatCurrency(summary.remainingBudget, currency)
                  : 'No budget set'
              }
              icon={PiggyBank}
              accent="secondary"
              subtext={
                summary.hasBudget
                  ? `Limit: ${formatCurrency(summary.monthlyBudget, currency)} (${summary.budgetUsagePercentage}% used)`
                  : `No monthly limit configured for ${periodLabel}`
              }
            />
          </div>
        </section>
      ) : null}

      {/* Highest Spending Category + Budget Usage Progress */}
      {!loading && !loadError && analytics ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          <article className="lg:col-span-5 rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  Highest Spending Category
                </p>
                <h3 className="mt-2 text-lg sm:text-xl font-semibold text-ink">
                  {highestCategory ? highestCategory.category : 'No expenses yet'}
                </h3>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-brand">
                <Award className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>

            {highestCategory ? (
              <div className="rounded-xl border border-line bg-elevated/40 p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-muted block">Total Spent</span>
                  <span className="mt-1 block text-lg font-semibold text-ink tabular-nums-financial">
                    {formatCurrency(highestCategory.total, currency)}
                  </span>
                </div>
                <Badge variant="primary">{highestCategory.percentage}% of expenses</Badge>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                No expense transactions were recorded in {periodLabel}.
              </p>
            )}
          </article>

          <div className="lg:col-span-7">
            <BudgetUsageCard summary={summary} monthLabel={periodLabel} />
          </div>
        </section>
      ) : null}

      {/* Charts Area */}
      {!loadError ? (
        <section
          aria-label="Financial analytics charts"
          className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6"
        >
          <div className="xl:col-span-7 min-w-0">
            <IncomeExpenseChart
              data={analytics?.monthlyTrend || []}
              loading={loading}
              error=""
              onRetry={loadDashboard}
              monthLabel={periodLabel}
            />
          </div>
          <div className="xl:col-span-5 min-w-0">
            <CategoryPieChart
              categories={analytics?.categoryBreakdown || []}
              loading={loading}
              error=""
              onRetry={loadDashboard}
              monthLabel={periodLabel}
            />
          </div>
        </section>
      ) : null}

      {/* Recent 5 Transactions */}
      {!loadError ? (
        <RecentTransactions
          transactions={analytics?.recentTransactions || []}
          loading={loading}
          error=""
          onRetry={loadDashboard}
          onAddTransaction={() => setIsAddModalOpen(true)}
        />
      ) : null}

      {/* Quick Add Transaction Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Transaction"
        description="Record a new income or expense transaction and refresh analytics."
      >
        <TransactionForm
          mode="create"
          onSubmit={handleQuickAddTransaction}
          onCancel={() => setIsAddModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
