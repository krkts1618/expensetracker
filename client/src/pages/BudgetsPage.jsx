import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  createBudget,
  deleteBudget,
  fetchBudgetByPeriod,
  fetchBudgets,
  updateBudget,
} from '../services/budgetService';
import { useUI } from '../hooks/useUI';
import { formatCurrency, formatMonthYearLabel } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import FilterDropdown from '../components/common/FilterDropdown';
import Modal from '../components/common/Modal';
import ProgressBar from '../components/common/ProgressBar';
import EmptyState from '../components/common/EmptyState';
import LoadingState from '../components/common/LoadingState';
import BudgetProgressCard from '../components/dashboard/BudgetProgressCard';
import BudgetForm from '../components/dashboard/BudgetForm';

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

const STATUS_BADGE_MAP = {
  healthy: { variant: 'success', label: 'Healthy', bar: 'success' },
  warning: { variant: 'warning', label: 'Warning', bar: 'warning' },
  exceeded: { variant: 'danger', label: 'Exceeded', bar: 'danger' },
};

export default function BudgetsPage() {
  const { selectedMonth, setSelectedMonth, currency } = useUI();

  const [yearNum, monthNum] = useMemo(() => {
    const [yrStr, moStr] = String(selectedMonth || '2026-12').split('-');
    const parsedYear = Number.parseInt(yrStr, 10) || 2026;
    const parsedMonth = Number.parseInt(moStr, 10) || 12;
    return [parsedYear, parsedMonth];
  }, [selectedMonth]);

  const periodLabel = useMemo(
    () => formatMonthYearLabel(monthNum, yearNum),
    [monthNum, yearNum]
  );

  const [periodBudget, setPeriodBudget] = useState(null);
  const [periodSummary, setPeriodSummary] = useState(null);
  const [allBudgets, setAllBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deletingBudget, setDeletingBudget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadBudgetData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [periodRes, listRes] = await Promise.all([
        fetchBudgetByPeriod(monthNum, yearNum),
        fetchBudgets(),
      ]);
      setPeriodBudget(periodRes.budget || null);
      setPeriodSummary(periodRes.summary || null);
      setAllBudgets(listRes || []);
    } catch (err) {
      setLoadError(err.message || 'Unable to load monthly budgets.');
    } finally {
      setLoading(false);
    }
  }, [monthNum, yearNum]);

  useEffect(() => {
    loadBudgetData();
  }, [loadBudgetData]);

  // Refresh budget spending figures when window regains focus
  useEffect(() => {
    function handleWindowFocus() {
      loadBudgetData();
    }
    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [loadBudgetData]);

  const handleMonthChange = (nextMonth) => {
    const padded = String(nextMonth).padStart(2, '0');
    setSelectedMonth(`${yearNum}-${padded}`);
  };

  const handleYearChange = (nextYear) => {
    const padded = String(monthNum).padStart(2, '0');
    setSelectedMonth(`${nextYear}-${padded}`);
  };

  const handleCreateBudget = async (payload) => {
    const data = await createBudget(payload);
    setIsCreateModalOpen(false);
    const label = formatMonthYearLabel(payload.month, payload.year);
    setSelectedMonth(`${payload.year}-${String(payload.month).padStart(2, '0')}`);
    setSuccessMessage(
      `Created monthly budget of ${formatCurrency(data.budget.monthlyLimit, currency)} for ${label}.`
    );
    await loadBudgetData();
  };

  const handleUpdateBudget = async (payload) => {
    const data = await updateBudget(editingBudget.id, {
      monthlyLimit: payload.monthlyLimit,
    });
    const label = formatMonthYearLabel(data.budget.month, data.budget.year);
    setEditingBudget(null);
    setSuccessMessage(
      `Updated ${label} budget limit to ${formatCurrency(data.budget.monthlyLimit, currency)}.`
    );
    await loadBudgetData();
  };

  const handleConfirmDelete = async () => {
    if (!deletingBudget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteBudget(deletingBudget.id);
      const label = formatMonthYearLabel(deletingBudget.month, deletingBudget.year);
      setDeletingBudget(null);
      setSuccessMessage(`Deleted budget for ${label}.`);
      await loadBudgetData();
    } catch (err) {
      setDeleteError(err.message || 'Unable to delete monthly budget.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budgets"
        description="Set monthly spending limits and monitor live expense utilization."
        badge={<Badge variant="primary">{allBudgets.length} Configured</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <FilterDropdown
              value={String(monthNum)}
              onChange={handleMonthChange}
              options={MONTH_CHOICES}
              icon={Calendar}
              ariaLabel="Select budget month"
              className="flex-1 sm:w-36"
            />
            <FilterDropdown
              value={String(yearNum)}
              onChange={handleYearChange}
              options={YEAR_CHOICES}
              ariaLabel="Select budget year"
              className="w-28"
            />
            <Button
              leftIcon={Plus}
              onClick={() => {
                setSuccessMessage('');
                setIsCreateModalOpen(true);
              }}
              className="w-full sm:w-auto"
            >
              Set Budget
            </Button>
          </div>
        }
      />

      {successMessage ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-xs sm:text-sm text-ink"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-success" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-muted hover:text-ink"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-xs sm:text-sm text-ink"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <Button size="sm" variant="secondary" onClick={loadBudgetData}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* Selected Month Overview Card */}
      <BudgetProgressCard
        monthLabel={periodLabel}
        budget={periodBudget}
        summary={periodSummary}
        loading={loading}
        onCreateBudget={() => {
          setSuccessMessage('');
          setIsCreateModalOpen(true);
        }}
        onEditBudget={(budget) => {
          setSuccessMessage('');
          setEditingBudget(budget);
        }}
        onDeleteBudget={(budget) => {
          setDeleteError('');
          setSuccessMessage('');
          setDeletingBudget(budget);
        }}
      />

      {/* Saved Monthly Budgets History */}
      <section aria-label="All configured monthly budgets" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-ink">All Monthly Budgets</h3>
            <p className="text-xs sm:text-sm text-muted">
              Select any period to inspect utilization or update its limit.
            </p>
          </div>
          <Badge variant="outline">{allBudgets.length} Total</Badge>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
            <LoadingState label="Loading budget periods..." />
          </div>
        ) : allBudgets.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No monthly budgets created yet"
            description="Create a monthly budget to monitor spending limits, warning alerts at 80%, and exceeded thresholds."
            action={
              <Button
                leftIcon={Plus}
                onClick={() => {
                  setSuccessMessage('');
                  setIsCreateModalOpen(true);
                }}
              >
                Create First Budget
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {allBudgets.map((item) => {
              const badgeMeta = STATUS_BADGE_MAP[item.status] || STATUS_BADGE_MAP.healthy;
              const isSelected = item.month === monthNum && item.year === yearNum;
              const label = formatMonthYearLabel(item.month, item.year);

              return (
                <article
                  key={item.id}
                  className={[
                    'rounded-2xl border bg-surface p-5 shadow-card space-y-4 transition-colors',
                    isSelected ? 'border-brand/50' : 'border-line hover:border-line/80',
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedMonth(
                            `${item.year}-${String(item.month).padStart(2, '0')}`
                          )
                        }
                        className="text-left text-sm font-semibold text-ink hover:text-cyan transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded"
                      >
                        {label}
                      </button>
                      <p className="mt-0.5 text-xs text-muted tabular-nums-financial">
                        Limit: {formatCurrency(item.monthlyLimit, currency)}
                      </p>
                    </div>
                    <Badge variant={badgeMeta.variant}>{badgeMeta.label}</Badge>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-muted">
                      <span>Spent: {formatCurrency(item.totalExpenses, currency)}</span>
                      <span className="font-medium text-ink tabular-nums-financial">
                        {item.budgetUsagePercentage}%
                      </span>
                    </div>
                    <ProgressBar
                      value={Math.min(100, item.budgetUsagePercentage)}
                      variant={badgeMeta.bar}
                      size="sm"
                      ariaLabel={`${label} spending progress`}
                    />
                    <div className="flex justify-between text-muted pt-0.5">
                      <span>Remaining</span>
                      <span
                        className={[
                          'font-medium tabular-nums-financial',
                          item.remainingBudget < 0 ? 'text-danger' : 'text-success',
                        ].join(' ')}
                      >
                        {formatCurrency(item.remainingBudget, currency)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={Pencil}
                      onClick={() => {
                        setSuccessMessage('');
                        setEditingBudget(item);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={Trash2}
                      onClick={() => {
                        setDeleteError('');
                        setSuccessMessage('');
                        setDeletingBudget(item);
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create Budget Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Set Monthly Budget"
        description="Configure a spending limit for a single month and year."
      >
        <BudgetForm
          mode="create"
          defaultMonth={monthNum}
          defaultYear={yearNum}
          onSubmit={handleCreateBudget}
          onCancel={() => setIsCreateModalOpen(false)}
        />
      </Modal>

      {/* Edit Budget Modal */}
      <Modal
        isOpen={Boolean(editingBudget)}
        onClose={() => setEditingBudget(null)}
        title="Edit Monthly Budget"
        description={
          editingBudget
            ? `Update spending limit for ${formatMonthYearLabel(
                editingBudget.month,
                editingBudget.year
              )}.`
            : ''
        }
      >
        <BudgetForm
          mode="edit"
          initialValues={editingBudget}
          onSubmit={handleUpdateBudget}
          onCancel={() => setEditingBudget(null)}
        />
      </Modal>

      {/* Delete Budget Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingBudget)}
        onClose={() => (!deleting ? setDeletingBudget(null) : undefined)}
        title="Delete Monthly Budget"
        description="Removing this budget deletes the spending cap only; your transactions remain intact."
        size="sm"
      >
        <div className="space-y-4">
          {deleteError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs text-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-danger mt-0.5" aria-hidden="true" />
              <span>{deleteError}</span>
            </div>
          ) : null}

          <div className="rounded-xl border border-line bg-elevated/40 p-4 text-sm">
            <p className="font-medium text-ink">
              {deletingBudget
                ? formatMonthYearLabel(deletingBudget.month, deletingBudget.year)
                : ''}
            </p>
            <p className="mt-1 text-xs text-muted">
              Limit: {formatCurrency(deletingBudget?.monthlyLimit, currency)}
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-line">
            <Button
              type="button"
              variant="ghost"
              disabled={deleting}
              onClick={() => setDeletingBudget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleting}
              onClick={handleConfirmDelete}
            >
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
