import { useMemo } from 'react';
import WidgetFrame from '../components/WidgetFrame';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { byPaymentMethod, summarize } from '../utils/metrics';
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
 * The best success rate is badged, and any method below the overall average is
 * badged too - so the answer to "which performs better?" is on screen, not
 * left as an exercise.
 */
export default function BoardMethodComparison({ id, density }) {
  const { rows, setFilter, filters } = useDashboard();

  const methods = useMemo(() => byPaymentMethod(rows), [rows]);
  const overall = useMemo(() => summarize(rows), [rows]);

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
          const belowAverage = method.count > 0 && method.successRate < overall.successRate;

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
              <div className="flex items-center justify-between gap-2">
                <span className="text-small font-semibold text-ink">{method.label}</span>
                {best && method.method === best.method && method.count > 0 ? (
                  <Badge tone="success">best</Badge>
                ) : belowAverage ? (
                  <Badge tone="warning">below avg</Badge>
                ) : null}
              </div>

              {/* The headline metric, with a meter underneath. */}
              <p className="metric-value text-metric-md mt-2">
                {method.count > 0 ? formatPercent(method.successRate, 1) : '-'}
              </p>
              <p className="label-caps">success rate</p>

              <div className="h-1.5 rounded-control bg-canvas overflow-hidden mt-2">
                <div
                  className="h-full rounded-control"
                  style={{
                    width: Math.max(2, method.successRate) + '%',
                    background: belowAverage ? '#dc3c3d' : '#1E3A5F',
                  }}
                />
              </div>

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
