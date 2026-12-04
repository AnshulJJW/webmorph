import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Button from './ui/Button';
import Icon from './ui/Icon';
import LayoutRenderer from './LayoutRenderer';
import { useDashboard } from '../hooks/useDashboard';

/**
 * The investigation workspace: a four-step path instead of a wall of widgets.
 *
 * Why a stepper at all? Because "investigate failures" is a sequence, not a
 * view. You look at the symptom, find what is abnormal, check what the platform
 * was doing, then fix it. Showing all four at once is the overview again.
 *
 * The steps themselves come from the layout engine (`layout.steps`), so this
 * component only tracks WHICH step is open - it does not decide what is on it.
 */
export default function InvestigationStepper() {
  const { layout, animate } = useDashboard();
  const steps = layout.steps || [];
  const [index, setIndex] = useState(0);

  // Going back to step 1 when the mode changes avoids landing on "Resolution"
  // of an investigation you never started.
  useEffect(() => {
    setIndex(0);
  }, [layout.intent]);

  if (steps.length === 0) return null;

  const safeIndex = Math.min(index, steps.length - 1);
  const step = steps[safeIndex];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === steps.length - 1;

  return (
    <div className="flex flex-col gap-4">
      {/* --- Progress stepper --- */}
      <nav aria-label="Investigation steps" className="card px-3 py-3">
        <ol className="flex items-center gap-1 overflow-x-auto">
          {steps.map((item, itemIndex) => {
            const done = itemIndex < safeIndex;
            const current = itemIndex === safeIndex;

            return (
              <li key={item.id} className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setIndex(itemIndex)}
                  aria-current={current ? 'step' : undefined}
                  className={
                    'flex items-center gap-2 px-2.5 py-1.5 rounded-control transition-colors ' +
                    (current ? 'bg-brand-50' : 'hover:bg-canvas')
                  }
                >
                  <span
                    className={
                      'w-5 h-5 rounded-control grid place-items-center text-micro font-semibold shrink-0 ' +
                      (done
                        ? 'bg-brand-500 text-white'
                        : current
                          ? 'bg-brand-500 text-white'
                          : 'bg-canvas text-ink-faint border border-border')
                    }
                  >
                    {done ? <Icon name="check" size={11} strokeWidth={2.6} /> : itemIndex + 1}
                  </span>
                  <span
                    className={
                      'text-small whitespace-nowrap ' +
                      (current ? 'font-semibold text-ink' : 'text-ink-muted')
                    }
                  >
                    {item.title}
                  </span>
                </button>

                {itemIndex < steps.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className={
                      'w-6 h-px mx-0.5 shrink-0 ' + (done ? 'bg-brand-300' : 'bg-border')
                    }
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* --- The current step's hint --- */}
      <div className="flex items-start gap-2">
        <span className="label-caps mt-0.5 shrink-0">
          Step {safeIndex + 1}/{steps.length}
        </span>
        <p className="text-small text-ink-muted">{step.hint}</p>
      </div>

      {/* --- The step's widgets --- */}
      <motion.div
        key={step.id}
        initial={animate ? { opacity: 0, x: 12 } : false}
        animate={animate ? { opacity: 1, x: 0 } : false}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <LayoutRenderer sections={step.sections} />
      </motion.div>

      {/* --- Navigation --- */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <Button onClick={() => setIndex(safeIndex - 1)} disabled={isFirst}>
          <Icon name="chevronLeft" size={14} />
          Back
        </Button>

        <span className="text-tiny text-ink-faint">
          {isLast ? 'Last step' : 'Next: ' + steps[safeIndex + 1].title}
        </span>

        <Button variant="primary" onClick={() => setIndex(safeIndex + 1)} disabled={isLast}>
          Next
          <Icon name="chevronRight" size={14} />
        </Button>
      </div>
    </div>
  );
}
