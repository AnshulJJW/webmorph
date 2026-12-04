/**
 * A small status pill, plus the two mappings that decide its colour.
 *
 * Keeping `statusTone` and `severityTone` next to the component means a
 * "failed" transaction is red in the table, in the chart tooltip and in the
 * alerts panel without each of those files repeating the rule.
 */
/** Spelled out so Tailwind can see each class name - see Button.jsx. */
const TONE_CLASS = {
  success: 'badge--success',
  warning: 'badge--warning',
  danger: 'badge--danger',
  info: 'badge--info',
  neutral: 'badge--neutral',
};

export default function Badge({ tone = 'neutral', children, className = '' }) {
  const toneClass = TONE_CLASS[tone] || TONE_CLASS.neutral;
  return <span className={['badge', toneClass, className].join(' ')}>{children}</span>;
}

/** transaction status -> badge tone */
export function statusTone(status) {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'danger';
  return 'warning';
}

/** event severity -> badge tone */
export function severityTone(severity) {
  if (severity === 'critical') return 'danger';
  if (severity === 'warning') return 'warning';
  return 'info';
}

/** event severity -> the coloured rail class used by timelines and alert rows */
export function severityRail(severity) {
  if (severity === 'critical') return 'rail rail--danger';
  if (severity === 'warning') return 'rail rail--warning';
  return 'rail rail--info';
}
