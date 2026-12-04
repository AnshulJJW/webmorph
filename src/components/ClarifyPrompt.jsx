import Icon from './ui/Icon';
import { INTENT_META } from '../engine/intent';

/**
 * Shown when the intent engine is not confident enough to act.
 *
 * Guessing wrong is worse than asking: a wrong guess throws away the operator's
 * screen and makes them start over. So below the confidence threshold we keep
 * the current layout and offer the candidates the engine was torn between -
 * two of them normally, all five when nothing matched at all.
 */
export default function ClarifyPrompt({ result, onPick, onDismiss }) {
  if (!result) return null;

  const nothingMatched = result.confidence === 0;

  return (
    <div
      role="status"
      className="rounded-card border border-warning-line/40 bg-warning-bg px-4 py-3 flex items-start gap-3"
    >
      <span className="text-warning-fg mt-0.5 shrink-0">
        <Icon name="info" size={16} />
      </span>

      <div className="flex-1 min-w-0">
        <p className="text-small font-semibold text-warning-fg">
          {nothingMatched
            ? 'I could not match that to a known task'
            : 'Not sure what you meant (' + result.confidence + '% confidence)'}
        </p>
        <p className="text-tiny text-warning-fg/80 mt-0.5">
          {nothingMatched
            ? 'Pick the workspace you want and the layout will reconfigure.'
            : 'Your request matched more than one task. Which did you mean?'}
        </p>

        <div className="flex items-center gap-2 flex-wrap mt-2.5">
          {result.candidates.map((intentId) => (
            <button
              key={intentId}
              type="button"
              onClick={() => onPick(intentId)}
              className="text-tiny font-medium px-2.5 py-1.5 rounded-control border border-warning-line/50
                         bg-surface text-ink hover:border-warning-line transition-colors"
            >
              {INTENT_META[intentId].label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        className="p-1 rounded-control text-warning-fg/70 hover:bg-surface/60 shrink-0"
        aria-label="Dismiss"
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}
