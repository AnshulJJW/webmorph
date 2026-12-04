import { useMemo } from 'react';
import WidgetFrame from '../components/WidgetFrame';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { failedTransactions } from '../utils/metrics';
import { formatCurrencyExact, formatTime, formatDate, reasonLabel, methodLabel } from '../utils/format';

/** How many rows to render. The table scrolls; the CSV export has everything. */
const MAX_ROWS = 60;

/**
 * The failed transaction list - the evidence table of the investigation.
 *
 * In the incident console the layout engine passes variant="compact", which
 * drops two columns and tightens the row height so more rows fit on screen.
 * Same component, same data, different density.
 */
export default function TableFailedTransactions({ id, variant = 'default', density }) {
  const { rows, rootCause } = useDashboard();

  const failures = useMemo(() => failedTransactions(rows), [rows]);
  const visible = failures.slice(0, MAX_ROWS);
  const compact = variant === 'compact' || density === 'compact';
  const flagged = rootCause.found ? rootCause.reason : null;

  if (failures.length === 0) {
    return (
      <WidgetFrame id={id} title="Failed transactions">
        <EmptyState
          title="No failed transactions"
          hint="Nothing matched the current filters, which is good news."
        />
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame
      id={id}
      title="Failed transactions"
      subtitle={
        failures.length > MAX_ROWS
          ? 'Showing ' + MAX_ROWS + ' of ' + failures.length + ', newest first'
          : failures.length + ' failures, newest first'
      }
      bodyClassName="p-0"
    >
      <div className="overflow-auto" style={{ maxHeight: compact ? 260 : 340 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Transaction</th>
              {!compact ? <th>Merchant</th> : null}
              <th>Method</th>
              {!compact ? <th>Region</th> : null}
              <th className="text-right">Amount</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id}>
                <td className="text-ink-muted">
                  <span className="tabular-nums">{formatTime(row.ms)}</span>
                  <span className="text-ink-faint ml-1.5 text-tiny">{formatDate(row.ms)}</span>
                </td>
                <td className="font-mono text-tiny text-ink-muted">{row.id}</td>
                {!compact ? <td className="text-ink">{row.merchant}</td> : null}
                <td>{methodLabel(row.paymentMethod)}</td>
                {!compact ? <td className="text-ink-muted">{row.region}</td> : null}
                <td className="text-right font-medium tabular-nums">
                  {formatCurrencyExact(row.amount)}
                </td>
                <td
                  className={
                    row.failureReason === flagged
                      ? 'font-semibold text-danger-fg'
                      : 'text-ink-muted'
                  }
                >
                  {reasonLabel(row.failureReason)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </WidgetFrame>
  );
}
