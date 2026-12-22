import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Download, X } from 'lucide-react';
import {
  downloadTransactionsCsv,
  fetchMonthlyReport,
} from '../services/reportService';
import { useUI } from '../hooks/useUI';
import { formatMonthYearLabel } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import FilterDropdown from '../components/common/FilterDropdown';
import ReportSummary from '../components/dashboard/ReportSummary';
import MonthlyTrendChart from '../components/dashboard/MonthlyTrendChart';
import CategoryBreakdown from '../components/dashboard/CategoryBreakdown';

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

export default function ReportsPage() {
  const { selectedMonth, setSelectedMonth } = useUI();

  const [yearNum, monthNum] = useMemo(() => {
    const [yrStr, moStr] = String(selectedMonth || '2026-12').split('-');
    return [Number.parseInt(yrStr, 10) || 2026, Number.parseInt(moStr, 10) || 12];
  }, [selectedMonth]);

  const periodLabel = useMemo(
    () => formatMonthYearLabel(monthNum, yearNum),
    [monthNum, yearNum]
  );

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState('');
  const [exportError, setExportError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchMonthlyReport(monthNum, yearNum);
      setReport(data);
    } catch (err) {
      setLoadError(err.message || 'Unable to load monthly report.');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [monthNum, yearNum]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleMonthChange = (nextMonth) => {
    setExportSuccess('');
    setExportError('');
    setSelectedMonth(`${yearNum}-${String(nextMonth).padStart(2, '0')}`);
  };

  const handleYearChange = (nextYear) => {
    setExportSuccess('');
    setExportError('');
    setSelectedMonth(`${nextYear}-${String(monthNum).padStart(2, '0')}`);
  };

  const handleCsvDownload = async () => {
    setExporting(true);
    setExportSuccess('');
    setExportError('');
    try {
      const { filename } = await downloadTransactionsCsv(monthNum, yearNum);
      setExportSuccess(`CSV download initiated: ${filename}`);
    } catch (err) {
      setExportError(err.message || 'Unable to export CSV report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description={`Monthly financial statement, category breakdown, and CSV export for ${periodLabel}.`}
        badge={<Badge variant="primary">Database Reports</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <FilterDropdown
              value={String(monthNum)}
              onChange={handleMonthChange}
              options={MONTH_CHOICES}
              icon={Calendar}
              ariaLabel="Select report month"
              className="flex-1 sm:w-36"
            />
            <FilterDropdown
              value={String(yearNum)}
              onChange={handleYearChange}
              options={YEAR_CHOICES}
              ariaLabel="Select report year"
              className="w-28"
            />
            <Button
              variant="secondary"
              leftIcon={Download}
              disabled={exporting}
              onClick={handleCsvDownload}
              className="w-full sm:w-auto"
            >
              {exporting ? 'Exporting CSV...' : 'Export CSV'}
            </Button>
          </div>
        }
      />

      {exportSuccess ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-xs sm:text-sm text-ink"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-success" aria-hidden="true" />
            <span>{exportSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportSuccess('')}
            aria-label="Dismiss message"
            className="rounded-lg p-1 text-muted hover:text-ink"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {exportError ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs sm:text-sm text-ink"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{exportError}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportError('')}
            aria-label="Dismiss error"
            className="rounded-lg p-1 text-muted hover:text-ink"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-5 text-sm text-ink"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load monthly report</p>
              <p className="mt-0.5 text-xs text-muted">{loadError}</p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={loadReport}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* Report Summary Metrics */}
      {!loadError ? (
        <ReportSummary
          summary={report?.summary}
          highestSpendingCategory={report?.highestSpendingCategory}
          monthLabel={periodLabel}
          loading={loading}
        />
      ) : null}

      {/* Six-Month Trend Chart & Category Breakdown */}
      {!loadError ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
          <div className="xl:col-span-7 min-w-0">
            <MonthlyTrendChart
              data={report?.monthlyTrend || []}
              loading={loading}
              error=""
              onRetry={loadReport}
              periodLabel={periodLabel}
            />
          </div>
          <div className="xl:col-span-5 min-w-0">
            <CategoryBreakdown
              categories={report?.categoryBreakdown || []}
              totalExpenses={report?.summary?.totalExpenses ?? 0}
              loading={loading}
              error=""
              onRetry={loadReport}
              monthLabel={periodLabel}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
