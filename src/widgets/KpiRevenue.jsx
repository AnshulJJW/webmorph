import { useMemo } from 'react';
import KpiTile from '../components/KpiTile';
import { useDashboard } from '../hooks/useDashboard';
import { summarize, todayVsBaseline } from '../utils/metrics';
import { formatCurrencyCompact, formatDelta } from '../utils/format';

/**
 * Total revenue.
 * Revenue means money actually collected, so only successful transactions are
 * counted - that rule lives in summarize() in src/utils/metrics.js.
 */
export default function KpiRevenue({ id, variant, density }) {
  const { rows } = useDashboard();

  const stats = useMemo(() => summarize(rows), [rows]);
  const trend = useMemo(() => todayVsBaseline(rows), [rows]);
  const hasBaseline = trend.baseline.revenue > 0;

  return (
    <KpiTile
      id={id}
      label="Total revenue"
      value={formatCurrencyCompact(stats.revenue)}
      delta={hasBaseline ? trend.change.revenue : null}
      deltaText={hasBaseline ? formatDelta(trend.change.revenue) : null}
      caption={hasBaseline ? 'today vs 6-day average' : 'successful payments only'}
      variant={variant === 'hero' ? 'hero' : 'default'}
      density={density}
    />
  );
}
