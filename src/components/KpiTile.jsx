import { motion } from 'framer-motion';
import WidgetFrame from './WidgetFrame';
import Icon from './ui/Icon';
import { useDashboard } from '../hooks/useDashboard';

/**
 * The shared presentation for all five KPI widgets.
 *
 * The five KPI widget files each work out their own number and then hand it to
 * this component, so the tiles stay pixel-identical while the maths stays in
 * the widget that owns it.
 *
 * props
 *   label     what the number is
 *   value     the already-formatted number (a string)
 *   caption   small grey text under the value
 *   delta     a number like 12.4, or null when there is nothing to compare
 *   deltaText pre-formatted delta text ("+12.4%" or "+2.1 pts")
 *   invert    true when going UP is bad (failed transactions)
 *   variant   'default' | 'hero' - hero is used by the sales report, where
 *             revenue is the headline rather than one number among five
 */
export default function KpiTile({
  id,
  label,
  value,
  caption,
  delta,
  deltaText,
  invert = false,
  variant = 'default',
  density = 'normal',
}) {
  const hero = variant === 'hero';
  const { animate } = useDashboard();

  // Work out whether the change is good news, bad news, or neutral.
  let tone = 'text-ink-muted';
  let arrow = null;
  if (delta !== null && delta !== undefined && Number.isFinite(delta) && Math.abs(delta) >= 0.05) {
    const isGood = invert ? delta < 0 : delta > 0;
    tone = isGood ? 'text-success-fg' : 'text-danger-fg';
    arrow = delta > 0 ? 'arrowUp' : 'arrowDown';
  }

  // The hero size steps down on narrow screens - at full size it overflows
  // its column and collides with the next statistic. The biggest step waits
  // for xl (1280px): the KPI row holds five tiles, so even a 1024px window
  // only gives each one about 180px.
  const valueClass = hero
    ? density === 'compact'
      ? 'text-metric-md sm:text-metric-lg'
      : 'text-metric-md sm:text-metric-lg xl:text-metric-xl'
    : density === 'compact'
      ? 'text-metric-sm'
      : 'text-metric-md';

  return (
    <WidgetFrame id={id} title={label} variant="metric">
      <div className={hero ? 'pt-3 pr-4 flex flex-col h-full justify-center' : density === 'compact' ? 'pt-2 pr-3' : 'pt-3 pr-4'}>
        <p className="label-caps">{label}</p>
        {/* Re-keyed on the value, so changing a filter visibly refreshes the
            number instead of swapping it silently. */}
        {animate ? (
          <motion.p
            key={value}
            initial={{ opacity: 0.35 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className={'metric-value mt-1 ' + valueClass}
          >
            {value}
          </motion.p>
        ) : (
          <p className={'metric-value mt-1 ' + valueClass}>{value}</p>
        )}

        <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
          {deltaText ? (
            <span className={'inline-flex items-center gap-0.5 text-tiny font-semibold ' + tone}>
              {arrow ? <Icon name={arrow} size={12} /> : null}
              {deltaText}
            </span>
          ) : null}
          {caption ? <span className="text-tiny text-ink-faint">{caption}</span> : null}
        </div>
      </div>
    </WidgetFrame>
  );
}
