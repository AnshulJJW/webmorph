import { useMemo } from 'react';
import KpiTile from '../components/KpiTile';
import { useDashboard } from '../hooks/useDashboard';
import { summarize, todayVsBaseline } from '../utils/metrics';
import { formatCurrency, formatDelta } from '../utils/format';

/** Average value of a collected payment: revenue / successful count. */
export default function KpiAvgTicket({ id, density }) {
  const { rows } = useDashboard();

  const stats = useMemo(() => summarize(rows), [rows]);
  const trend = useMemo(() => todayVsBaseline(rows), [rows]);
  const hasBaseline = trend.baseline.avgTicket > 0;

  return (
    <KpiTile
      id={id}
      label="Avg ticket size"
      value={formatCurrency(Math.round(stats.avgTicket))}
      delta={hasBaseline ? trend.change.avgTicket : null}
      deltaText={hasBaseline ? formatDelta(trend.change.avgTicket) : null}
      caption={hasBaseline ? 'today vs 6-day average' : 'per successful payment'}
      density={density}
    />
  );
}
