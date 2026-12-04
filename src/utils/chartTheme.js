/**
 * Chart colours, in one place.
 *
 * Two sets: the normal light surface, and the dark incident console. The dark
 * set is NOT an automatic flip of the light one - each colour was chosen so it
 * still clears contrast and colour-blindness separation on the dark surface.
 *
 * The data hue is navy, not the black used by buttons and chips. That split
 * is the rule: black is for things you ACT on, navy is for things you READ.
 * Black bars at this weight also read as heavy slabs on a light canvas.
 *
 * Deliberately small. WebMorph never needs a 5-colour categorical palette
 * because its charts are either:
 *   - one hue, ranked (failures by reason, by region, by method), or
 *   - volume plus failures, which is two series, or
 *   - a status colour used together with a text label, never on its own.
 */

const LIGHT = {
  data: '#1E3A5F', // the single data hue, used for most bars and areas
  dataSoft: 'rgba(30, 58, 95, 0.12)',
  danger: '#dc3c3d', // failures, critical severity
  warning: '#fbb315',
  good: '#0aac23',
  muted: '#C8C4BB', // de-emphasised bars in an "emphasis" chart
  grid: '#E6E3DD',
  axis: '#5E5B55',
  surface: '#FFFFFF',
  border: '#E3E0DA',
  label: '#141414',
};

const DARK = {
  data: '#7FA3D4',
  dataSoft: 'rgba(127, 163, 212, 0.16)',
  danger: '#eb6263',
  warning: '#fbb315',
  good: '#0aac23',
  muted: '#3E3E3B',
  grid: '#2A2A28',
  axis: '#938F88',
  surface: '#1E1E1C',
  border: '#323230',
  label: '#F0EFEC',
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
