import { motion } from 'framer-motion';
import Button from './ui/Button';
import Icon from './ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import { describeConfidence, INTENT_META } from '../engine/intent';
import { chartColors } from '../utils/chartTheme';

/**
 * "Why this layout?" - the explainability panel.
 *
 * Everything shown here comes from `layout.explain`, which the layout engine
 * builds while it is making its decisions. The panel does no reasoning of its
 * own; it is a readout. That matters: if the panel could compute its own
 * explanation it could disagree with the actual layout, which would make it
 * worse than useless.
 */
export default function ExplainPanel({ onClose, intentResult }) {
  const { layout, showWidget, dark } = useDashboard();
  const explain = layout.explain;

  // The filter values the engine pulled out of the sentence (src/engine/entities.js).
  const scope = intentResult && intentResult.entities ? intentResult.entities.matched : [];

  const facts = [
    { label: 'Detected intent', value: explain.intentLabel },
    { label: 'Confidence', value: explain.confidence + '%' },
    { label: 'Urgency', value: explain.urgent ? 'Detected' : 'Not detected' },
    { label: 'Device class', value: explain.device + ' (' + explain.screenWidth + 'px)' },
    { label: 'Accessibility mode', value: explain.accessibility ? 'On' : 'Off' },
    { label: 'Density', value: explain.density },
    {
      label: 'Widgets shown',
      value: explain.visibleCount + ' of ' + explain.totalWidgets,
    },
  ];

  return (
    <motion.aside
      role="dialog"
      aria-label="Why this layout?"
      className="fixed inset-y-0 right-0 z-40 w-full sm:w-[420px] bg-surface border-l border-border
                 shadow-panel flex flex-col"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 380, damping: 36 }}
    >
      <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border">
        <div>
          <h2 className="text-lead font-semibold text-ink">Why this layout?</h2>
          <p className="text-tiny text-ink-muted mt-0.5">
            Every rule the engine applied, in order.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-control text-ink-muted hover:bg-canvas hover:text-ink"
          aria-label="Close panel"
        >
          <Icon name="close" size={16} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">
        {/* Confidence, with a meter so the number is readable at a glance. */}
        <section>
          <p className="label-caps mb-2">Intent detection</p>
          <div className="flex items-baseline gap-2">
            <span className="metric-value text-metric-md">{explain.confidence}%</span>
            <span className="text-small text-ink-muted">confidence</span>
          </div>
          <div className="h-1.5 rounded-control bg-canvas overflow-hidden mt-2">
            <div
              className="h-full rounded-control"
              style={{
                width: Math.max(2, explain.confidence) + '%',
                // the dark console needs a lighter fill or the bar vanishes
                background: explain.confidence >= 55 ? chartColors(dark).data : '#fbb315',
              }}
            />
          </div>
          {intentResult ? (
            <p className="text-tiny text-ink-muted mt-2">{describeConfidence(intentResult)}</p>
          ) : null}
          {intentResult && intentResult.query ? (
            <p className="text-tiny text-ink-faint mt-1.5">
              Request: &ldquo;{intentResult.query}&rdquo;
            </p>
          ) : null}
        </section>

        {/* Matched keywords */}
        <section>
          <p className="label-caps mb-2">Matched keywords</p>
          {explain.matchedKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {explain.matchedKeywords.map((keyword) => (
                <span
                  key={keyword}
                  className="text-tiny font-mono px-1.5 py-0.5 rounded-control bg-brand-50 text-brand-700 border border-brand-100"
                >
                  {keyword}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-tiny text-ink-faint">
              None - this layout was selected directly rather than from text.
            </p>
          )}

          {explain.urgencyKeywords.length > 0 ? (
            <div className="mt-2.5">
              <p className="label-caps mb-1.5">Urgency words</p>
              <div className="flex flex-wrap gap-1.5">
                {explain.urgencyKeywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="text-tiny font-mono px-1.5 py-0.5 rounded-control bg-danger-bg text-danger-fg"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* Scope taken from the sentence. Separate from the keywords above:
            those chose the LAYOUT, these chose the DATA. */}
        {scope.length > 0 ? (
          <section>
            <p className="label-caps mb-2">Filters applied from your request</p>
            <dl className="flex flex-col gap-1.5">
              {scope.map((item) => (
                <div key={item.key} className="flex items-baseline gap-2 text-small">
                  <dt className="text-ink-faint w-20 shrink-0">{item.key}</dt>
                  <dd className="font-medium text-ink">{item.label}</dd>
                </div>
              ))}
            </dl>
            <p className="text-tiny text-ink-faint mt-2">
              Remove any of these from the chips above the dashboard.
            </p>
          </section>
        ) : null}

        {/* Context */}
        <section>
          <p className="label-caps mb-2">Context used</p>
          <dl className="grid grid-cols-2 gap-px bg-border border border-border rounded-card overflow-hidden">
            {facts.map((fact, index) => (
              <div
                key={fact.label}
                // An odd number of facts would leave a blank cell, so the last
                // one spans the full width instead.
                className={
                  'bg-surface px-3 py-2 ' +
                  (index === facts.length - 1 && facts.length % 2 === 1 ? 'col-span-2' : '')
                }
              >
                <dt className="text-tiny text-ink-faint">
                  {fact.label}
                </dt>
                <dd className="text-small font-medium text-ink mt-0.5 first-letter:uppercase">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Promoted */}
        {explain.promoted.length > 0 ? (
          <section>
            <p className="label-caps mb-2">Moved towards the top</p>
            <ul className="flex flex-col gap-1.5">
              {explain.promoted.map((entry) => (
                <li
                  key={entry.id + entry.position}
                  className="flex items-start gap-2 text-small text-ink"
                >
                  <span className="text-success-fg mt-0.5 shrink-0">
                    <Icon name="arrowUp" size={13} />
                  </span>
                  <span>
                    <span className="font-medium">{entry.title}</span>
                    <span className="text-ink-muted"> - {entry.why}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Hidden */}
        <section>
          <p className="label-caps mb-2">Left out ({explain.hidden.length})</p>
          <ul className="flex flex-col gap-1">
            {explain.hidden.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-2 text-small py-0.5"
              >
                <span className="min-w-0">
                  <span className="text-ink">{entry.title}</span>
                  <span className="block text-tiny text-ink-faint">{entry.why}</span>
                </span>
                {entry.restorable ? (
                  <Button size="sm" variant="ghost" onClick={() => showWidget(entry.id)}>
                    Show
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        {/* The rules themselves */}
        <section>
          <p className="label-caps mb-2">Rules applied</p>
          <ol className="flex flex-col gap-2">
            {explain.rules.map((rule, index) => (
              <li key={index} className="flex gap-2 text-small text-ink-muted">
                <span className="text-micro font-semibold text-ink-faint mt-1 shrink-0">
                  {index + 1}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>
        </section>

        <p className="text-tiny text-ink-faint border-t border-border pt-3">
          {INTENT_META[explain.intent].description} Detection is rule-based keyword scoring in
          src/engine/intent.js - no machine learning and no network calls.
        </p>
      </div>
    </motion.aside>
  );
}
