/**
 * Chart colours, in one place.
 *
 * Two sets: the normal light surface, and the dark incident console. The dark
 * set is NOT an automatic flip of the light one - each colour was chosen so it
 * still clears contrast and colour-blindness separation on the dark surface.
 *
 * Deliberately small. WebMorph never needs a 5-colour categorical palette
 * because its charts are either:
 *   - one hue, ranked (failures by reason, by region, by method), or
 *   - volume plus failures, which is two series, or
 *   - a status colour used together with a text label, never on its own.
 */

const LIGHT = {
  data: '#1E3A5F', // the single data hue, used for most bars and areas
  dataSoft: 'rgba(0, 137, 123, 0.14)',
  danger: '#dc3c3d', // failures, critical severity
  warning: '#fbb315',
  good: '#0aac23',
  muted: '#CBD1DA', // de-emphasised bars in an "emphasis" chart
  grid: '#E8EBEF',
  axis: '#5A6678',
  surface: '#FFFFFF',
  border: '#E2E5EA',
  label: '#131A24',
};

const DARK = {
  data: '#7FA3D4',
  dataSoft: 'rgba(39, 163, 145, 0.18)',
  danger: '#eb6263',
  warning: '#fbb315',
  good: '#0aac23',
  muted: '#3A4451',
  grid: '#252D38',
  axis: '#8F9AAA',
  surface: '#1C222B',
  border: '#2C3540',
  label: '#E9EDF3',
};

/** Pick the right set. Every chart widget calls this once. */
export function chartColors(dark) {
  return dark ? DARK : LIGHT;
}

/** Shared axis styling so all charts look like the same product. */
export function axisProps(colors) {
  return {
    tick: { fontSize: 11, fill: colors.axis },
    stroke: colors.border,
    tickLine: false,
  };
}

/**
 * Plot height in pixels for a given density.
 *
 * Recharts' ResponsiveContainer measures its parent, so the parent needs a real
 * pixel height - a percentage height inside an auto-sized card resolves to zero
 * and the chart renders blank with no error.
 */
export function chartHeight(density) {
  return density === 'compact' ? 190 : 250;
}
