import { useMemo } from 'react';
import {
  ComposedChart,
  AreaChart,
  LineChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import WidgetFrame from '../components/WidgetFrame';
import ChartTooltip from '../components/charts/ChartTooltip';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { timeSeries, seriesByDay, PAYMENT_METHODS } from '../utils/metrics';
import { chartColors, axisProps, chartHeight } from '../utils/chartTheme';
import { formatNumber, formatCurrencyCompact, formatPercent, methodLabel } from '../utils/format';

/**
 * Transactions over time.
 *
 * One widget, three presentations, chosen by the `variant` prop that the layout
 * engine sets per intent:
 *
 *   default  volume area + a failure line  (overview, investigation)
 *   revenue  a single revenue area          (sales report)
 *   byMethod four small charts, one per method (comparison mode)
 *
 * This is a good example of what "the interface reconfigures" means in
 * practice: the same widget answers a different question in each mode.
 *
 * The x-axis switches between hours and days automatically: when the range is
 * "today" an hourly axis is what makes a mid-morning incident visible at all.
 */
export default function ChartTransactionsOverTime({ id, variant = 'default', density }) {
  const { rows, filters, dark } = useDashboard();
  const colors = chartColors(dark);
  const axis = axisProps(colors);
  const height = chartHeight(density);

  const series = useMemo(() => timeSeries(rows, filters.range), [rows, filters.range]);
  const granularityLabel = series.granularity === 'hour' ? 'by hour, today' : 'by day, last 7 days';

  /* --- Comparison mode: four small multiples ------------------------- */
  if (variant === 'byMethod') {
    return (
      <WidgetFrame
        id={id}
        title="Success rate trend by method"
        subtitle="One chart per method, same scale"
      >
        <div className="grid grid-cols-2 gap-3" style={{ height }}>
          {PAYMENT_METHODS.map((method) => (
            <MethodSparkChart
              key={method}
              method={method}
              rows={rows}
              colors={colors}
              dark={dark}
            />
          ))}
        </div>
      </WidgetFrame>
    );
  }

  /* --- Sales mode: revenue only -------------------------------------- */
  if (variant === 'revenue') {
    return (
      <WidgetFrame id={id} title="Revenue trend" subtitle={granularityLabel}>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series.points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={colors.grid} vertical={false} />
              <XAxis dataKey="label" {...axis} interval="preserveStartEnd" />
              <YAxis {...axis} width={58} tickFormatter={(value) => formatCurrencyCompact(value)} />
              <Tooltip
                cursor={{ stroke: colors.border }}
                content={<ChartTooltip dark={dark} formatValue={(v) => formatCurrencyCompact(v)} />}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke={colors.data}
                strokeWidth={2}
                fill={colors.dataSoft}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </WidgetFrame>
    );
  }

  /* --- Default: volume plus failures --------------------------------- */
  if (rows.length === 0) {
    return (
      <WidgetFrame id={id} title="Transactions over time">
        <EmptyState title="No transactions in range" hint="Widen the filters to see the trend." />
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame
      id={id}
      title="Transactions over time"
      subtitle={granularityLabel}
      actions={
        <div className="hidden sm:flex items-center gap-3 text-tiny text-ink-muted">
          <LegendItem color={colors.data} label="Attempted" />
          <LegendItem color={colors.danger} label="Failed" />
        </div>
      }
    >
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series.points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={colors.grid} vertical={false} />
            <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={16} />
            <YAxis {...axis} width={34} allowDecimals={false} />
            <Tooltip
              cursor={{ stroke: colors.border }}
              content={<ChartTooltip dark={dark} formatValue={(v) => formatNumber(v)} />}
            />
            <Area
              type="monotone"
              dataKey="total"
              name="Attempted"
              stroke={colors.data}
              strokeWidth={2}
              fill={colors.dataSoft}
            />
            <Line
              type="monotone"
              dataKey="failed"
              name="Failed"
              stroke={colors.danger}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </WidgetFrame>
  );
}

/** A dot plus a name. Our own legend, so it matches the product typography. */
function LegendItem({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-control" style={{ background: color }} />
      {label}
    </span>
  );
}

/** One small multiple: success rate per day for a single payment method. */
function MethodSparkChart({ method, rows, colors, dark }) {
  const points = useMemo(
    () => seriesByDay(rows.filter((row) => row.paymentMethod === method)),
    [rows, method]
  );

  const latest = points[points.length - 1];

  return (
    <div className="flex flex-col min-h-0">
      <div className="flex items-baseline justify-between">
        <span className="text-tiny font-semibold text-ink">{methodLabel(method)}</span>
        <span className="text-tiny text-ink-muted tabular-nums">
          {latest ? formatPercent(latest.successRate, 0) : '-'}
        </span>
      </div>
      <div className="flex-1 min-h-[58px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
            <YAxis domain={[0, 100]} hide />
            <Tooltip
              content={
                <ChartTooltip dark={dark} formatValue={(value) => formatPercent(value, 1)} />
              }
            />
            <Line
              type="monotone"
              dataKey="successRate"
              name="Success rate"
              stroke={colors.data}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
