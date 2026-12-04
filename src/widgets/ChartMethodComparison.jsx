import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import WidgetFrame from '../components/WidgetFrame';
import ChartTooltip from '../components/charts/ChartTooltip';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { byPaymentMethod, summarize } from '../utils/metrics';
import { chartColors, axisProps, chartHeight } from '../utils/chartTheme';
import { formatPercent, formatCurrencyCompact, formatNumber } from '../utils/format';

/**
 * Payment method performance.
 *
 * variant 'default' - success rate per method, with a dashed reference line at
 *                     the overall average, so "better or worse than us" is
 *                     readable without doing arithmetic.
 * variant 'revenue' - revenue per method, used by the sales report.
 *
 * One hue again: the four methods are being ranked, not identified, so colour
 * would add nothing except noise.
 */
export default function ChartMethodComparison({ id, variant = 'default', density }) {
  const { rows, dark } = useDashboard();
  const colors = chartColors(dark);
  const axis = axisProps(colors);
  const height = chartHeight(density);

  const data = useMemo(() => byPaymentMethod(rows), [rows]);
  const overall = useMemo(() => summarize(rows), [rows]);
  const showRevenue = variant === 'revenue';

  if (rows.length === 0) {
    return (
      <WidgetFrame id={id} title="Payment method performance">
        <EmptyState title="No transactions in range" hint="Widen the filters to compare methods." />
      </WidgetFrame>
    );
  }

  // Revenue view ranks by money; performance view keeps the success-rate order.
  const points = showRevenue ? [...data].sort((a, b) => b.revenue - a.revenue) : data;
  const dataKey = showRevenue ? 'revenue' : 'successRate';

  const formatValue = (value) =>
    showRevenue ? formatCurrencyCompact(value) : formatPercent(value, 1);

  return (
    <WidgetFrame
      id={id}
      title={showRevenue ? 'Revenue by method' : 'Success rate by method'}
      subtitle={
        showRevenue
          ? 'Collected revenue per channel'
          : 'Dashed line = overall ' + formatPercent(overall.successRate, 1)
      }
    >
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={points}
            layout="vertical"
            margin={{ top: 4, right: 52, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke={colors.grid} horizontal={false} />
            <XAxis
              type="number"
              {...axis}
              hide
              domain={showRevenue ? [0, 'dataMax'] : [0, 100]}
            />
            <YAxis type="category" dataKey="label" {...axis} width={76} />
            <Tooltip
              cursor={{ fill: dark ? 'rgba(255,255,255,0.04)' : 'rgba(19,26,36,0.04)' }}
              content={
                <ChartTooltip
                  dark={dark}
                  formatValue={(value, entry) =>
                    formatValue(value) +
                    '  (' +
                    formatNumber(entry.payload.count) +
                    ' attempts)'
                  }
                />
              }
            />
            {!showRevenue ? (
              <ReferenceLine
                x={overall.successRate}
                stroke={colors.axis}
                strokeDasharray="4 3"
              />
            ) : null}
            <Bar
              dataKey={dataKey}
              name={showRevenue ? 'Revenue' : 'Success rate'}
              fill={colors.data}
              radius={[0, 4, 4, 0]}
              barSize={density === 'compact' ? 14 : 20}
            >
              <LabelList
                dataKey={dataKey}
                position="right"
                formatter={formatValue}
                style={{ fontSize: 11, fill: colors.axis, fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </WidgetFrame>
  );
}
