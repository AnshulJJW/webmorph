import { useMemo } from 'react';
import KpiTile from '../components/KpiTile';
import { useDashboard } from '../hooks/useDashboard';
import { summarize, todayVsBaseline } from '../utils/metrics';
import { formatPercent } from '../utils/format';

/**
 * Success rate.
 * The change is shown in PERCENTAGE POINTS, not as a percentage of a
 * percentage - "+2.1 pts" is unambiguous, "+2.4%" would not be.
 */
export default function KpiSuccessRate({ id, density }) {
  const { rows } = useDashboard();

  const stats = useMemo(() => summarize(rows), [rows]);
  const trend = useMemo(() => todayVsBaseline(rows), [rows]);
  const hasBaseline = trend.baseline.count > 0;
  const points = trend.change.successRatePoints;

  return (
    <KpiTile
      id={id}
      label="Success rate"
      value={formatPercent(stats.successRate)}
      delta={hasBaseline ? points : null}
      deltaText={hasBaseline ? (points > 0 ? '+' : '') + points.toFixed(1) + ' pts' : null}
      caption={hasBaseline ? 'today vs 6-day average' : formatNumberCaption(stats)}
      density={density}
    />
  );
}

/** Small helper so the caption is useful when there is nothing to compare. */
function formatNumberCaption(stats) {
  return stats.successCount + ' of ' + stats.count + ' succeeded';
}
