import { useMemo } from 'react';
import KpiTile from '../components/KpiTile';
import { useDashboard } from '../hooks/useDashboard';
import { summarize, todayVsBaseline } from '../utils/metrics';
import { formatNumber, formatDelta } from '../utils/format';

/** Total attempted transactions - every status, because this is volume. */
export default function KpiTransactions({ id, density }) {
  const { rows } = useDashboard();

  const stats = useMemo(() => summarize(rows), [rows]);
  const trend = useMemo(() => todayVsBaseline(rows), [rows]);
  const hasBaseline = trend.baseline.count > 0;

  return (
    <KpiTile
      id={id}
      label="Transactions"
      value={formatNumber(stats.count)}
      delta={hasBaseline ? trend.change.count : null}
      deltaText={hasBaseline ? formatDelta(trend.change.count) : null}
      caption={hasBaseline ? 'today vs 6-day average' : 'attempts in range'}
      density={density}
    />
  );
}
