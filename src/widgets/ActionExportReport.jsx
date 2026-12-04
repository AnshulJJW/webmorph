import { useState } from 'react';
import WidgetFrame from '../components/WidgetFrame';
import Button from '../components/ui/Button';
import Icon from '../components/ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import { buildCsv, downloadCsv, fileStamp } from '../utils/csv';
import { seriesByDay } from '../utils/metrics';
import { formatNumber } from '../utils/format';

/**
 * CSV export.
 *
 * Exports exactly what is on screen: `rows` is the filtered dataset, so if the
 * operator narrowed down to failed UPI payments in the West region, that is
 * what lands in the file. Everything happens in the browser - see
 * src/utils/csv.js for how a Blob becomes a download.
 */
export default function ActionExportReport({ id, variant = 'default', density }) {
  const { rows, filters } = useDashboard();
  const [message, setMessage] = useState(null);

  /** Column definitions: `get` lets us reshape a value on the way out. */
  const transactionColumns = [
    { key: 'id', label: 'Transaction ID' },
    { key: 'timestamp', label: 'Timestamp' },
    { key: 'amount', label: 'Amount (INR)' },
    { key: 'status', label: 'Status' },
    { key: 'failureReason', label: 'Failure reason', get: (row) => row.failureReason || '' },
    { key: 'paymentMethod', label: 'Payment method' },
    { key: 'region', label: 'Region' },
    { key: 'merchant', label: 'Merchant' },
  ];

  const exportTransactions = () => {
    const csv = buildCsv(transactionColumns, rows);
    const filename = 'webmorph-transactions-' + fileStamp() + '.csv';
    downloadCsv(filename, csv);
    setMessage('Exported ' + formatNumber(rows.length) + ' transactions to ' + filename);
  };

  const exportSummary = () => {
    const daily = seriesByDay(rows);
    const csv = buildCsv([
      { key: 'key', label: 'Date' },
      { key: 'total', label: 'Transactions' },
      { key: 'success', label: 'Successful' },
      { key: 'failed', label: 'Failed' },
      { key: 'pending', label: 'Pending' },
      { key: 'revenue', label: 'Revenue (INR)', get: (row) => Math.round(row.revenue) },
      {
        key: 'successRate',
        label: 'Success rate (%)',
        get: (row) => row.successRate.toFixed(2),
      },
    ], daily);
    const filename = 'webmorph-daily-summary-' + fileStamp() + '.csv';
    downloadCsv(filename, csv);
    setMessage('Exported a 7-day summary to ' + filename);
  };

  const activeFilters = Object.keys(filters).filter(
    (key) => key !== 'range' && filters[key] !== 'all'
  );

  return (
    <WidgetFrame id={id} title="Export report" subtitle="Downloads the current selection as CSV">
      <div
        className={
          'flex gap-4 ' + (variant === 'wide' ? 'flex-col sm:flex-row sm:items-center sm:justify-between' : 'flex-col')
        }
      >
        <div>
          <p className="text-small text-ink">
            <span className="font-semibold">{formatNumber(rows.length)}</span> transactions in the
            current selection
            {activeFilters.length > 0 ? (
              <span className="text-ink-muted">
                {' '}
                ({activeFilters.map((key) => key + ': ' + filters[key]).join(', ')})
              </span>
            ) : null}
            .
          </p>
          <p className="text-tiny text-ink-faint mt-1">
            Generated in the browser - no server involved.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="primary" onClick={exportTransactions} disabled={rows.length === 0}>
            <Icon name="download" size={14} />
            Transactions
          </Button>
          <Button onClick={exportSummary} disabled={rows.length === 0}>
            <Icon name="download" size={14} />
            Daily summary
          </Button>
        </div>
      </div>

      {/* Confirmation, so a download that the browser hid is still visible. */}
      {message ? (
        <p
          role="status"
          className="mt-3 flex items-start gap-1.5 text-tiny font-medium text-success-fg"
        >
          <Icon name="check" size={14} className="mt-0.5 shrink-0" />
          {message}
        </p>
      ) : null}
    </WidgetFrame>
  );
}
