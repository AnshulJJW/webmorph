import { useState } from 'react';
import Button from './ui/Button';
import Icon from './ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import { failedTransactions } from '../utils/metrics';
import { buildCsv, downloadCsv, fileStamp } from '../utils/csv';
import { formatTime, formatNumber, reasonLabel } from '../utils/format';

/**
 * The incident console's quick actions.
 *
 * These are real, not decorative. There is no backend to page an engineer, so
 * each button does something that genuinely works in the browser:
 *
 *   Acknowledge  records an acknowledgement, with the time, and shows it
 *   Copy summary writes a plain-text incident summary to the clipboard
 *   Export       downloads today's failed transactions as CSV
 *
 * A button that pretended to open a pager would be a fake button, and the
 * project brief rules those out.
 */
export default function IncidentActions() {
  const { rootCause, rows, acknowledged, setAcknowledged } = useDashboard();
  const [message, setMessage] = useState(null);

  const acknowledge = () => {
    if (acknowledged) {
      setAcknowledged(null);
      setMessage('Acknowledgement cleared.');
      return;
    }
    const now = Date.now();
    setAcknowledged(now);
    setMessage('Incident acknowledged at ' + formatTime(now) + '.');
  };

  const copySummary = async () => {
    const lines = rootCause.found
      ? [
          'INCIDENT SUMMARY - WebMorph',
          'Anomaly: ' + reasonLabel(rootCause.reason),
          'Today: ' + rootCause.todayCount + ' failures (baseline ' + rootCause.baselinePerDay.toFixed(1) + '/day)',
          'Window: ' + formatTime(rootCause.windowStartMs) + ' - ' + formatTime(rootCause.windowEndMs),
          'Most affected: ' + rootCause.topMethod + ', ' + rootCause.topRegion + ' region',
          'Suspected cause: ' +
            (rootCause.primaryEvent
              ? rootCause.primaryEvent.title + ' on ' + rootCause.primaryEvent.affectedService
              : 'not identified'),
          'Value at risk: INR ' + Math.round(rootCause.impactedAmount),
        ]
      : ['INCIDENT SUMMARY - WebMorph', 'No anomaly detected against the 6-day baseline.'];

    const text = lines.join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setMessage('Incident summary copied to the clipboard.');
    } catch (error) {
      // Clipboard access can be blocked; say so rather than failing silently.
      console.warn('Clipboard write failed', error);
      setMessage('Could not reach the clipboard - the browser blocked it.');
    }
  };

  const exportFailures = () => {
    const failures = failedTransactions(rows);
    const csv = buildCsv([
      { key: 'id', label: 'Transaction ID' },
      { key: 'timestamp', label: 'Timestamp' },
      { key: 'amount', label: 'Amount (INR)' },
      { key: 'failureReason', label: 'Failure reason' },
      { key: 'paymentMethod', label: 'Payment method' },
      { key: 'region', label: 'Region' },
      { key: 'merchant', label: 'Merchant' },
    ], failures);
    const filename = 'webmorph-incident-failures-' + fileStamp() + '.csv';
    downloadCsv(filename, csv);
    setMessage('Exported ' + formatNumber(failures.length) + ' failures to ' + filename);
  };

  return (
    <div className="flex flex-col items-start lg:items-end gap-1.5">
      <div className="flex items-center gap-2 flex-wrap">
        <Button size="sm" variant={acknowledged ? 'secondary' : 'danger'} onClick={acknowledge}>
          <Icon name={acknowledged ? 'check' : 'alert'} size={13} />
          {acknowledged ? 'Acknowledged ' + formatTime(acknowledged) : 'Acknowledge'}
        </Button>
        <Button size="sm" onClick={copySummary}>
          Copy summary
        </Button>
        <Button size="sm" onClick={exportFailures}>
          <Icon name="download" size={13} />
          Export failures
        </Button>
      </div>

      {message ? (
        <p role="status" className="text-tiny text-console-muted">
          {message}
        </p>
      ) : null}
    </div>
  );
}
