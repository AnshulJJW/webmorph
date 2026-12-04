import { useState } from 'react';
import Icon from './ui/Icon';

/**
 * "Was this layout helpful?"
 *
 * Shown once per intent, after a transformation. The answer is saved to
 * localStorage so the question is not asked again for that mode - being nagged
 * after every single change would be worse than not asking at all.
 */
export default function FeedbackBar({ modeLabel, onVote, onDismiss }) {
  const [voted, setVoted] = useState(null);

  const vote = (helpful) => {
    setVoted(helpful);
    onVote(helpful);
    // Leave the thank-you on screen briefly, then get out of the way.
    window.setTimeout(onDismiss, 1400);
  };

  return (
    <div className="flex items-center justify-between gap-3 flex-wrap rounded-card border border-border bg-raised px-4 py-2.5">
      {voted === null ? (
        <>
          <p className="text-small text-ink">
            Was the <span className="font-semibold">{modeLabel}</span> layout helpful?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => vote(true)}
              className="flex items-center gap-1.5 text-tiny font-medium px-2.5 py-1.5 rounded-control
                         border border-border bg-surface text-ink-muted hover:text-success-fg hover:border-success-line"
            >
              <Icon name="thumbUp" size={14} />
              Yes
            </button>
            <button
              type="button"
              onClick={() => vote(false)}
              className="flex items-center gap-1.5 text-tiny font-medium px-2.5 py-1.5 rounded-control
                         border border-border bg-surface text-ink-muted hover:text-danger-fg hover:border-danger-line"
            >
              <Icon name="thumbDown" size={14} />
              No
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="p-1.5 rounded-control text-ink-faint hover:bg-canvas"
              aria-label="Dismiss feedback request"
            >
              <Icon name="close" size={13} />
            </button>
          </div>
        </>
      ) : (
        <p role="status" className="flex items-center gap-1.5 text-small text-success-fg font-medium">
          <Icon name="check" size={14} />
          Thanks - saved locally for this layout.
        </p>
      )}
    </div>
  );
}
