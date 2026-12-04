import { useState } from 'react';
import Button from './ui/Button';
import Icon from './ui/Icon';
import { INTENT_META } from '../engine/intent';

/** The order the example chips appear in. */
const CHIPS = [
  'overview',
  'investigate_failures',
  'sales_report',
  'urgent_incident',
  'compare_methods',
];

/**
 * The command bar: "What do you want to do?"
 *
 * This component is deliberately dumb. It owns one piece of state - the text
 * currently in the box - and calls the two functions it was given:
 *
 *   onSubmit(text)       the user typed a sentence and pressed Enter
 *   onPickIntent(id)     the user clicked a chip, so there is nothing to detect
 *
 * All the intelligence (detection, confidence, layout) happens in App.jsx and
 * the engines. Keeping it out of here is what makes the engines testable
 * without rendering any UI.
 */
export default function CommandBar({ onSubmit, onPickIntent, activeIntent, lastQuery }) {
  const [text, setText] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setText('');
  };

  return (
    <div className="flex flex-col gap-2.5">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none">
            <Icon name="search" size={16} />
          </span>
          <input
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="What do you want to do? e.g. why are payments failing?"
            aria-label="Describe what you want to do"
            className="w-full h-10 pl-9 pr-3 rounded-control border border-border-strong bg-surface
                       text-base text-ink placeholder:text-ink-faint
                       focus:outline-none focus:border-brand-400 focus:shadow-focus transition-shadow"
          />
        </div>
        <Button type="submit" variant="primary" disabled={!text.trim()} className="h-10 px-4">
          Reconfigure
          <Icon name="chevronRight" size={14} />
        </Button>
      </form>

      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-micro uppercase tracking-wider text-ink-faint mr-1">Try</span>
        {CHIPS.map((intentId) => {
          const meta = INTENT_META[intentId];
          const active = activeIntent === intentId;
          return (
            <button
              key={intentId}
              type="button"
              onClick={() => onPickIntent(intentId)}
              title={meta.description}
              className={
                'text-tiny px-2.5 py-1 rounded-pill border transition-colors ' +
                (active
                  ? 'bg-brand-500 border-brand-500 text-white font-medium'
                  : 'bg-surface border-border text-ink-muted hover:border-border-strong hover:text-ink')
              }
            >
              {meta.label}
            </button>
          );
        })}
        {lastQuery ? (
          <span className="text-tiny text-ink-faint ml-1 truncate max-w-[18rem]">
            last request: &ldquo;{lastQuery}&rdquo;
          </span>
        ) : null}
      </div>
    </div>
  );
}
