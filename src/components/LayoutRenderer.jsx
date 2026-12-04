import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { getWidgetComponent } from '../widgets';
import { useDashboard } from '../hooks/useDashboard';

/**
 * Turns the layout engine's output into real React components.
 *
 * This is the "dynamic component rendering" part of WebMorph. Nothing here
 * knows what a KPI or a chart is - it reads a list of widget ids, looks each
 * one up in src/widgets/index.js, and renders it with the size and variant the
 * engine decided on.
 *
 * Two section kinds:
 *   strip  a row of equal-ish tiles (the KPI row) - flexbox, so five tiles fit
 *          just as well as three
 *   grid   a 12-column grid. `gridAutoFlow: dense` lets a small widget backfill
 *          a gap left by a wide one, which keeps the page tidy after the engine
 *          reorders things.
 *
 * Framer Motion's `layout` prop does the animation: when the same widget exists
 * before and after a transformation, it slides from its old box to its new one
 * instead of disappearing and reappearing.
 */
export default function LayoutRenderer({ sections }) {
  const { density, animate } = useDashboard();
  const gap = density === 'compact' ? 'gap-3' : 'gap-4';

  return (
    <LayoutGroup>
      <div className={'flex flex-col ' + gap}>
        {sections.map((section) =>
          section.kind === 'strip' ? (
            <div key={section.id} className={'flex flex-wrap ' + gap}>
              <AnimatePresence initial={false}>
                {section.widgets.map((widget) => (
                  <WidgetSlot
                    key={widget.id}
                    widget={widget}
                    animate={animate}
                    density={density}
                    style={{ flexGrow: widget.cols, flexBasis: 0, minWidth: 158 }}
                  />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div
              key={section.id}
              className={'grid grid-cols-12 ' + gap}
              style={{ gridAutoFlow: 'dense' }}
            >
              <AnimatePresence initial={false}>
                {section.widgets.map((widget) => (
                  <WidgetSlot
                    key={widget.id}
                    widget={widget}
                    animate={animate}
                    density={density}
                    style={{ gridColumn: 'span ' + widget.cols + ' / span ' + widget.cols }}
                  />
                ))}
              </AnimatePresence>
            </div>
          )
        )}
      </div>
    </LayoutGroup>
  );
}

/** One animated slot holding one widget. */
function WidgetSlot({ widget, animate, density, style }) {
  const Component = getWidgetComponent(widget.id);
  if (!Component) return null;

  // In accessibility mode (or with the OS "reduce motion" setting) we render a
  // plain div: no movement, no fade, no layout animation.
  if (!animate) {
    return (
      <div style={style} className="min-w-0">
        <Component id={widget.id} variant={widget.variant} density={density} />
      </div>
    );
  }

  return (
    <motion.div
      layout
      layoutId={widget.id}
      style={style}
      className="min-w-0"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        layout: { type: 'spring', stiffness: 320, damping: 32 },
        duration: 0.22,
        ease: 'easeOut',
      }}
    >
      <Component id={widget.id} variant={widget.variant} density={density} />
    </motion.div>
  );
}
