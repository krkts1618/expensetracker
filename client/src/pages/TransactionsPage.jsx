import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Filter,
  Plus,
  RotateCcw,
  Tag,
  X,
} from 'lucide-react';
import { ALL_CATEGORIES } from '../constants/finance';
import {
  createTransaction,
  deleteTransaction,
  fetchTransactions,
  updateTransaction,
} from '../services/transactionService';
import { useUI } from '../hooks/useUI';
import { formatCurrency } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import Modal from '../components/common/Modal';
import TransactionTable from '../components/dashboard/TransactionTable';
import TransactionForm from '../components/dashboard/TransactionForm';

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'income', label: 'Income Only' },
  { value: 'expense', label: 'Expense Only' },
];

const SORT_OPTIONS = [
  { value: 'desc', label: 'Newest First' },
  { value: 'asc', label: 'Oldest First' },
];

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10 per page' },
  { value: '20', label: '20 per page' },
  { value: '50', label: '50 per page' },
];

export default function TransactionsPage() {
  const { currency } = useUI();

  // Filter & pagination state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState('10');

  // Data & UI states
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deletingTransaction, setDeletingTransaction] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Debounce title search before querying API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'All Categories' },
      ...ALL_CATEGORIES.map((category) => ({ value: category, label: category })),
    ],
    []
  );

  const hasInvalidRanges = useMemo(() => {
    if (startDate && endDate && startDate > endDate) {
      return 'End date must be on or after start date.';
    }
    if (minAmount !== '' && Number(minAmount) < 0) {
      return 'Minimum amount cannot be negative.';
    }
    if (maxAmount !== '' && Number(maxAmount) < 0) {
      return 'Maximum amount cannot be negative.';
    }
    if (
      minAmount !== '' &&
      maxAmount !== '' &&
      Number(minAmount) > Number(maxAmount)
    ) {
      return 'Maximum amount must be greater than or equal to minimum amount.';
    }
    return '';
  }, [startDate, endDate, minAmount, maxAmount]);

  const loadTransactions = useCallback(async () => {
    if (hasInvalidRanges) {
      setLoading(false);
      setLoadError(hasInvalidRanges);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchTransactions({
        search: debouncedSearch,
        category: categoryFilter,
        type: typeFilter,
        startDate,
        endDate,
        minAmount,
        maxAmount,
        sortOrder,
        page,
        limit,
      });
      setTransactions(data.transactions || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setLoadError(err.message || 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [
    hasInvalidRanges,
    debouncedSearch,
    categoryFilter,
    typeFilter,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    sortOrder,
    page,
    limit,
  ]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      categoryFilter ||
      typeFilter ||
      startDate ||
      endDate ||
      minAmount !== '' ||
      maxAmount !== ''
  );

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryFilter('');
    setTypeFilter('');
    setStartDate('');
    setEndDate('');
    setMinAmount('');
    setMaxAmount('');
    setSortOrder('desc');
    setPage(1);
  };

  const handleCreate = async (payload) => {
    const created = await createTransaction(payload);
    setIsAddModalOpen(false);
    setSuccessMessage(`Added "${created.title}" successfully.`);
    setPage(1);
    await loadTransactions();
  };

  const handleUpdate = async (payload) => {
    const updated = await updateTransaction(editingTransaction.id, payload);
    setEditingTransaction(null);
    setSuccessMessage(`Updated "${updated.title}" successfully.`);
    await loadTransactions();
  };

  const handleConfirmDelete = async () => {
    if (!deletingTransaction) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteTransaction(deletingTransaction.id);
      const deletedTitle = deletingTransaction.title;
      setDeletingTransaction(null);
      setSuccessMessage(`Deleted "${deletedTitle}" successfully.`);
      if (transactions.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await loadTransactions();
      }
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete transaction.');
    } finally {
      setDeleting(false);
    }
  };

  const dateInputClass =
    'w-full min-h-[42px] rounded-xl border border-line bg-elevated/70 px-3.5 py-2 text-sm text-ink transition-colors focus:border-brand focus:bg-elevated focus:outline-none focus:ring-2 focus:ring-brand/30';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Create, search, filter, edit, and delete your personal income and expense records."
        badge={
          <Badge variant="primary">
            {pagination ? `${pagination.totalItems} Total` : 'Live Ledger'}
          </Badge>
        }
        actions={
          <Button
            leftIcon={Plus}
            onClick={() => {
              setSuccessMessage('');
              setIsAddModalOpen(true);
            }}
            className="w-full sm:w-auto"
          >
            Add Transaction
          </Button>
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

      {/* Search & Multi-Filter Controls */}
      <section
        aria-label="Transaction filters"
        className="rounded-2xl border border-line bg-surface p-4 sm:p-5 shadow-card space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">Search Title</span>
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search by title..."
              ariaLabel="Search transactions by title"
            />
          </div>

          <FilterDropdown
            label="Category"
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val);
              setPage(1);
            }}
            options={categoryOptions}
            icon={Tag}
          />

          <FilterDropdown
            label="Transaction Type"
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setPage(1);
            }}
            options={TYPE_OPTIONS}
            icon={Filter}
          />

          <FilterDropdown
            label="Sort by Date"
            value={sortOrder}
            onChange={(val) => {
              setSortOrder(val);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            icon={ArrowUpDown}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tx-start-date" className="text-xs font-medium text-muted">
              From Date
            </label>
            <input
              id="tx-start-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className={dateInputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="tx-end-date" className="text-xs font-medium text-muted">
              To Date
            </label>
            <input
              id="tx-end-date"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className={dateInputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="tx-min-amount" className="text-xs font-medium text-muted">
              Min Amount
            </label>
            <input
              id="tx-min-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={minAmount}
              onChange={(e) => {
                setMinAmount(e.target.value);
                setPage(1);
              }}
              className={`${dateInputClass} tabular-nums-financial`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="tx-max-amount" className="text-xs font-medium text-muted">
              Max Amount
            </label>
            <input
              id="tx-max-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="Any"
              value={maxAmount}
              onChange={(e) => {
                setMaxAmount(e.target.value);
                setPage(1);
              }}
              className={`${dateInputClass} tabular-nums-financial`}
            />
          </div>

          <FilterDropdown
            label="Page Size"
            value={limit}
            onChange={(val) => {
              setLimit(val);
              setPage(1);
            }}
            options={PAGE_SIZE_OPTIONS}
          />
        </div>

        {hasActiveFilters ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <p className="text-xs text-muted">
              Active filters applied to your persisted transactions.
            </p>
            <Button
              size="sm"
              variant="ghost"
              leftIcon={RotateCcw}
              onClick={resetFilters}
            >
              Reset Filters
            </Button>
          </div>
        ) : null}
      </section>

      {/* Error State */}
      {loadError ? (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-xs sm:text-sm text-ink"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          {!hasInvalidRanges ? (
            <Button size="sm" variant="secondary" onClick={loadTransactions}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Responsive Table + Pagination + Empty/Loading States */}
      <TransactionTable
        transactions={transactions}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onAddTransaction={() => {
          setSuccessMessage('');
          setIsAddModalOpen(true);
        }}
        onEditTransaction={(item) => {
          setSuccessMessage('');
          setEditingTransaction(item);
        }}
        onDeleteTransaction={(item) => {
          setDeleteError('');
          setSuccessMessage('');
          setDeletingTransaction(item);
        }}
      />

      {/* Add Transaction Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Transaction"
        description="Record a new income or expense transaction."
      >
        <TransactionForm
          mode="create"
          onSubmit={handleCreate}
          onCancel={() => setIsAddModalOpen(false)}
        />
      </Modal>

      {/* Edit Transaction Modal */}
      <Modal
        isOpen={Boolean(editingTransaction)}
        onClose={() => setEditingTransaction(null)}
        title="Edit Transaction"
        description="Update transaction details."
      >
        <TransactionForm
          mode="edit"
          initialValues={editingTransaction}
          onSubmit={handleUpdate}
          onCancel={() => setEditingTransaction(null)}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingTransaction)}
        onClose={() => (!deleting ? setDeletingTransaction(null) : undefined)}
        title="Delete Transaction"
        description="This action permanently removes the transaction from your ledger."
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
            <p className="font-medium text-ink">{deletingTransaction?.title}</p>
            <p className="mt-1 text-xs text-muted">
              {deletingTransaction?.category} •{' '}
              {formatCurrency(deletingTransaction?.amount, currency)}
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-line">
            <Button
              type="button"
              variant="ghost"
              disabled={deleting}
              onClick={() => setDeletingTransaction(null)}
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
