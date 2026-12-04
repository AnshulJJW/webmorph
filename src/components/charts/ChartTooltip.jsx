/**
 * One tooltip component for every Recharts chart in the app.
 *
 * Recharts calls this with `active`, `payload` (the hovered series values) and
 * `label` (the x-axis value). We render our own markup so the tooltip matches
 * the product instead of looking like a chart library default.
 *
 * `formatValue` lets each chart decide how to print its numbers - a currency
 * chart and a count chart need different formatting but the same tooltip.
 */
export default function ChartTooltip({ active, payload, label, formatValue, dark }) {
  if (!active || !payload || payload.length === 0) return null;

  const background = dark ? '#232B36' : '#FFFFFF';
  const border = dark ? '#3A4451' : '#E2E5EA';
  const text = dark ? '#E9EDF3' : '#131A24';
  const muted = dark ? '#9AA5B5' : '#5A6678';

  return (
    <div
      className="rounded-control border px-3 py-2 shadow-raised text-tiny"
      style={{ background, borderColor: border, color: text, minWidth: 140 }}
    >
      {label ? (
        <p className="font-semibold mb-1" style={{ color: text }}>
          {label}
        </p>
      ) : null}

      {payload.map((entry) => (
        <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5" style={{ color: muted }}>
            <span
              className="inline-block w-2 h-2 rounded-control"
              style={{ background: entry.color || entry.fill }}
            />
            {entry.name}
          </span>
          <span className="font-semibold tabular-nums" style={{ color: text }}>
            {formatValue ? formatValue(entry.value, entry) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}
