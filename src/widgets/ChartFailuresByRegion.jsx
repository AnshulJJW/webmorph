import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
  Cell,
  ResponsiveContainer,
} from 'recharts';
import WidgetFrame from '../components/WidgetFrame';
import ChartTooltip from '../components/charts/ChartTooltip';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { failuresByRegion } from '../utils/metrics';
import { chartColors, axisProps, chartHeight } from '../utils/chartTheme';
import { formatNumber, formatPercent } from '../utils/format';

/**
 * Failures by region - ranked bars, a single hue.
 *
 * The tooltip adds each region's own failure RATE, which matters because a big
 * region naturally has more failures in absolute terms. The count tells you
 * where the volume is; the rate tells you where the problem is.
 */
export default function ChartFailuresByRegion({ id, density }) {
  const { rows, dark, setFilter, filters } = useDashboard();
  const colors = chartColors(dark);
  const axis = axisProps(colors);
  const height = chartHeight(density);

  const data = useMemo(() => failuresByRegion(rows), [rows]);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <WidgetFrame id={id} title="Failures by region">
        <EmptyState title="No failures in range" hint="Nothing failed with the current filters." />
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame
      id={id}
      title="Failures by region"
      subtitle="Click a bar to filter - rate shown on hover"
    >
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 36, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke={colors.grid} horizontal={false} />
            <XAxis type="number" {...axis} allowDecimals={false} hide />
            <YAxis type="category" dataKey="name" {...axis} width={62} />
            <Tooltip
              cursor={{ fill: dark ? 'rgba(255,255,255,0.04)' : 'rgba(19,26,36,0.04)' }}
              content={
                <ChartTooltip
                  dark={dark}
                  formatValue={(value, entry) =>
                    formatNumber(value) +
                    ' of ' +
                    formatNumber(entry.payload.total) +
                    '  (' +
                    formatPercent(entry.payload.failureRate, 1) +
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
              onClick={(entry) =>
                setFilter('region', filters.region === entry.name ? 'all' : entry.name)
              }
              cursor="pointer"
            >
              {data.map((item) => (
                <Cell
                  key={item.name}
                  fill={colors.data}
                  opacity={filters.region === 'all' || filters.region === item.name ? 1 : 0.35}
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
    </WidgetFrame>
  );
}
