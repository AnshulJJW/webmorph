import Icon from './ui/Icon';
import { useDashboard } from '../hooks/useDashboard';

/**
 * The card every widget sits inside.
 *
 * Responsibilities:
 *   - draw the card, its title and its optional action area
 *   - offer the pin and hide controls (personalisation)
 *   - record that the widget was interacted with, for the priority nudge
 *
 * Why one frame instead of each widget drawing its own card?
 * Because then "pin" and "hide" had to be implemented seventeen times, and the
 * cards would slowly drift apart visually. A widget only renders its content.
 *
 * `variant="bare"` drops the header - a big number reads better without a
 * title bar above it. `variant="metric"` additionally drops the card itself:
 * the KPI row is a line of statistics on the page, ruled like a financial
 * statement, not five identical boxes.
 */
export default function WidgetFrame({
  id,
  title,
  subtitle,
  actions,
  variant = 'default',
  className = '',
  bodyClassName = '',
  children,
}) {
  const { trackWidget, isPinned, togglePin, hideWidget, density } = useDashboard();
  const pinned = isPinned(id);

  // Any click inside the widget counts as "I used this one".
  // This must run in the BUBBLE phase, not capture: tracking sets state, and a
  // state update dispatched before the click reaches its target re-renders the
  // widget mid-click. That resets a controlled input's DOM value, React's change
  // tracker then sees no change, and onChange never fires - which silently broke
  // the resolution checklist's checkboxes. Nothing here stops propagation, so
  // bubbling reaches this handler just as reliably.
  const handleInteraction = () => trackWidget(id);

  const controls = (
    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
      <button
        type="button"
        className={
          'p-1 rounded-control hover:bg-canvas ' +
          (pinned ? 'text-brand-500' : 'text-ink-faint hover:text-ink')
        }
        onClick={() => togglePin(id)}
        aria-pressed={pinned}
        title={pinned ? 'Unpin from this view' : 'Pin to the top of this view'}
      >
        <Icon name="pin" size={14} />
      </button>
      <button
        type="button"
        className="p-1 rounded-control text-ink-faint hover:bg-canvas hover:text-ink"
        onClick={() => hideWidget(id)}
        title="Hide from this view"
      >
        <Icon name="eyeOff" size={14} />
      </button>
    </div>
  );

  const pad = density === 'compact' ? 'p-3' : density === 'comfortable' ? 'p-5' : 'p-4';

  // A metric sits on the page under a rule; everything else is a card.
  const shell =
    variant === 'metric'
      ? 'group relative flex flex-col border-t-2 border-border'
      : 'card group relative flex flex-col overflow-hidden';

  return (
    <section
      className={shell + ' ' + className}
      onClick={handleInteraction}
      aria-label={title}
    >
      {variant === 'bare' || variant === 'metric' ? (
        <>
          <div className="absolute top-1.5 right-1.5 z-10">{controls}</div>
          <div className={'flex-1 ' + (bodyClassName || pad)}>{children}</div>
        </>
      ) : (
        <>
          <header className="card-head">
            <div className="min-w-0">
              <h3 className="card-title truncate">
                {title}
                {pinned ? (
                  <span className="ml-1.5 align-middle text-brand-500" title="Pinned">
                    <Icon name="pin" size={11} className="inline" />
                  </span>
                ) : null}
              </h3>
              {subtitle ? (
                <p className="text-tiny text-ink-muted mt-0.5 truncate">{subtitle}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {actions}
              {controls}
            </div>
          </header>
          <div className={'flex-1 min-h-0 ' + (bodyClassName || pad)}>{children}</div>
        </>
      )}
    </section>
  );
}
