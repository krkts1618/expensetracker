import { Link } from 'react-router-dom';
import { ArrowRight, Plus, ReceiptText } from 'lucide-react';
import Badge from '../common/Badge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';

export default function RecentTransactionsCard({ onAddTransaction }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-ink">Recent Transactions</h3>
            <Badge variant="outline">Ledger Preview</Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Latest income and expense activity once connected to your backend ledger.
          </p>
        </div>

        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan hover:text-cyan/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded-lg py-1"
        >
          <span>View Transactions Page</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Column header preview on medium+ screens */}
      <div className="hidden md:grid grid-cols-12 gap-4 rounded-t-xl border border-b-0 border-line bg-elevated/45 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
        <span className="col-span-4">Transaction</span>
        <span className="col-span-3">Category</span>
        <span className="col-span-2">Date</span>
        <span className="col-span-1">Type</span>
        <span className="col-span-2 text-right">Amount</span>
      </div>

      <EmptyState
        compact
        icon={ReceiptText}
        title="No recent transactions yet"
        description="Real financial entries will appear here after the MongoDB and Express API layers are implemented in Phases 2 and 4."
        className="md:rounded-t-none"
        action={
          <Button size="sm" leftIcon={Plus} onClick={onAddTransaction}>
            Preview Add Transaction
          </Button>
        }
      />
    </section>
  );
}
