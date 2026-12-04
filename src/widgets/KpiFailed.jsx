import { useMemo } from 'react';
import KpiTile from '../components/KpiTile';
import { useDashboard } from '../hooks/useDashboard';
import { summarize, todayVsBaseline } from '../utils/metrics';
import { formatNumber, formatPercent, formatDelta } from '../utils/format';

/**
 * Failed transactions.
 * `invert` tells the tile that a rise here is bad news, so the arrow turns red
 * when the number goes up instead of green.
 */
export default function KpiFailed({ id, density }) {
  const { rows } = useDashboard();

  const stats = useMemo(() => summarize(rows), [rows]);
  const trend = useMemo(() => todayVsBaseline(rows), [rows]);
  const hasBaseline = trend.baseline.failedCount > 0;

  return (
    <KpiTile
      id={id}
      label="Failed transactions"
      value={formatNumber(stats.failedCount)}
      delta={hasBaseline ? trend.change.failedCount : null}
      deltaText={hasBaseline ? formatDelta(trend.change.failedCount) : null}
      caption={formatPercent(stats.failureRate) + ' of attempts'}
      invert
      density={density}
    />
  );
}
