import { useMemo } from 'react';
import WidgetFrame from '../components/WidgetFrame';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { byPaymentMethod } from '../utils/metrics';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatNumber,
  formatPercent,
  reasonLabel,
} from '../utils/format';

/**
 * The comparison board - four columns, one per payment method.
 *
 * This is the structural centre of comparison mode. Every column shows the
 * same metrics in the same order at the same vertical position, because that
 * alignment is what makes a comparison readable: your eye runs across one row
 * and reads four values of the same thing.
 *
 * The columns arrive sorted best-first, so rank is already carried by
 * position. What position cannot show is the SIZE of the gap, so every column
 * states its own distance from the leader in percentage points instead.
 */
export default function BoardMethodComparison({ id }) {
  const { rows, setFilter, filters } = useDashboard();

  const methods = useMemo(() => byPaymentMethod(rows), [rows]);

  if (rows.length === 0) {
    return (
      <WidgetFrame id={id} title="Method comparison">
        <EmptyState title="No transactions in range" hint="Widen the filters to compare methods." />
      </WidgetFrame>
    );
  }

  const withVolume = methods.filter((method) => method.count > 0);
  const best = withVolume[0]; // byPaymentMethod sorts by success rate already
  const worst = withVolume[withVolume.length - 1];

  return (
    <WidgetFrame
      id={id}
      title="Method comparison"
      subtitle={
        best && worst && best.method !== worst.method
          ? best.label +
            ' leads on success rate (' +
            formatPercent(best.successRate, 1) +
            '), ' +
            worst.label +
            ' trails (' +
            formatPercent(worst.successRate, 1) +
            ')'
          : 'Same metrics, same order, for every channel'
      }
    >
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        {methods.map((method) => {
          const active = filters.method === method.method;

          return (
            <button
              key={method.method}
              type="button"
              onClick={() => setFilter('method', active ? 'all' : method.method)}
              className={
                'text-left rounded-card border p-3.5 transition-colors ' +
                (active
                  ? 'border-brand-400 bg-brand-50'
                  : 'border-border bg-raised hover:border-border-strong')
              }
            >
              <span className="text-small font-semibold text-ink">{method.label}</span>

              <p className="metric-value text-metric-md mt-2">
                {method.count > 0 ? formatPercent(method.successRate, 1) : '-'}
              </p>
              <p className="label-caps">success rate</p>
              <p className="text-tiny text-ink-faint mt-0.5">
                {method.count === 0
                  ? 'nothing in range'
                  : method.method === best.method
                    ? 'highest of ' + withVolume.length
                    : (best.successRate - method.successRate).toFixed(1) +
                      ' points behind ' +
                      best.label}
              </p>

              <dl className="mt-3 flex flex-col gap-1.5 text-tiny">
                <Row label="Transactions" value={formatNumber(method.count)} />
                <Row label="Failed" value={formatNumber(method.failedCount)} />
                <Row label="Revenue" value={formatCurrencyCompact(method.revenue)} />
                <Row
                  label="Avg ticket"
                  value={method.avgTicket ? formatCurrency(Math.round(method.avgTicket)) : '-'}
                />
                <Row
                  label="Top failure"
                  value={
                    method.topFailureReason ? reasonLabel(method.topFailureReason) : 'none'
                  }
                />
              </dl>
            </button>
          );
        })}
      </div>
    </WidgetFrame>
  );
}

/** One aligned label/value line inside a comparison column. */
function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-medium text-ink tabular-nums text-right">{value}</dd>
    </div>
  );
}
