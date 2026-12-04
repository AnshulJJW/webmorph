import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
  ResponsiveContainer,
} from 'recharts';
import WidgetFrame from '../components/WidgetFrame';
import ChartTooltip from '../components/charts/ChartTooltip';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { failuresByReason } from '../utils/metrics';
import { chartColors, axisProps, chartHeight } from '../utils/chartTheme';
import { formatNumber, formatPercent } from '../utils/format';

/**
 * Failures by reason, as ranked horizontal bars.
 *
 * Two deliberate chart decisions:
 *
 * 1. Horizontal bars, not a pie. The reader needs to rank five reasons and
 *    compare close values; bars on a shared baseline do that far better than
 *    slices, and the long labels fit.
 * 2. One hue, with ONE bar emphasised. The reason that the root-cause analysis
 *    flagged as abnormal is drawn in the danger colour and everything else in
 *    the neutral data colour. Five different colours would have made the five
 *    reasons look equally interesting, which is the opposite of the point.
 */
export default function ChartFailuresByReason({ id, density }) {
  const { rows, dark, rootCause, setFilter, filters } = useDashboard();
  const colors = chartColors(dark);
  const axis = axisProps(colors);
  const height = chartHeight(density);

  const data = useMemo(() => failuresByReason(rows), [rows]);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const flagged = rootCause.found ? rootCause.reason : null;

  if (total === 0) {
    return (
      <WidgetFrame id={id} title="Failures by reason">
        <EmptyState title="No failures in range" hint="Nothing failed with the current filters." />
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame
      id={id}
      title="Failures by reason"
      subtitle={formatNumber(total) + ' failed payments'}
    >
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 36, left: 0, bottom: 0 }}
            barCategoryGap={density === 'compact' ? 4 : 8}
          >
            <CartesianGrid stroke={colors.grid} horizontal={false} />
            <XAxis type="number" {...axis} allowDecimals={false} hide />
            <YAxis type="category" dataKey="name" {...axis} width={108} />
            <Tooltip
              cursor={{ fill: dark ? 'rgba(255,255,255,0.04)' : 'rgba(19,26,36,0.04)' }}
              content={
                <ChartTooltip
                  dark={dark}
                  formatValue={(value, entry) =>
                    formatNumber(value) +
                    '  (' +
                    formatPercent(entry.payload ? entry.payload.share : 0, 0) +
                    ')'
                  }
                />
              }
            />
            <Bar
              dataKey="value"
              name="Failures"
              radius={[0, 4, 4, 0]}
              barSize={density === 'compact' ? 14 : 18}
              // Clicking a bar filters the whole dashboard to that reason.
              onClick={(entry) =>
                setFilter('reason', filters.reason === entry.reason ? 'all' : entry.reason)
              }
              cursor="pointer"
            >
              {data.map((item) => (
                <Cell
                  key={item.reason}
                  fill={item.reason === flagged ? colors.danger : colors.data}
                  opacity={filters.reason === 'all' || filters.reason === item.reason ? 1 : 0.35}
                />
              ))}
              <LabelList
                dataKey="value"
                position="right"
                style={{ fontSize: 11, fill: colors.axis, fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {flagged ? (
        <p className="px-4 pb-3 text-tiny text-ink-muted">
          <span className="font-semibold" style={{ color: colors.danger }}>
            Highlighted
          </span>{' '}
          = abnormal versus the 6-day baseline. Click a bar to filter.
        </p>
      ) : null}
    </WidgetFrame>
  );
}
