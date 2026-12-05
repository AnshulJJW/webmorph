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
  const { rows, rowsAllReasons, filters } = useDashboard();

  // Filtering to one failure reason leaves nothing but failures, so a success
  // rate over those rows is always 0% - true, and useless. Answer the question
  // the operator meant: of everything in this method/region/period, how much
  // succeeded?
  const byReason = filters.reason !== 'all';
  const scope = byReason ? rowsAllReasons : rows;

  const stats = useMemo(() => summarize(scope), [scope]);
  const trend = useMemo(() => todayVsBaseline(scope), [scope]);
  const hasBaseline = trend.baseline.count > 0;
  const points = trend.change.successRatePoints;

  return (
    <KpiTile
      id={id}
      label={byReason ? 'Success rate (all reasons)' : 'Success rate'}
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
