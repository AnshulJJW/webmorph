import Icon from './ui/Icon';

/**
 * The filters WebMorph set for you, taken from your own sentence.
 *
 * "failed UPI payments in West today" does not just pick the investigation
 * layout - it also narrows the data to UPI, to the West region, and to today.
 * That is a real change to application state, so the operator must be able to
 * SEE it and UNDO it. Each chip is removable; remove one and the page widens
 * again immediately.
 *
 * A chip disappears once its filter no longer holds the extracted value,
 * whether it was cleared here or from the filter bar above.
 */
export default function AppliedScope({ matched, filters, onClear }) {
  if (!matched || matched.length === 0) return null;

  const live = matched.filter((item) => filters[item.key] === item.value);
  if (live.length === 0) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap mt-3 pt-3 border-t border-border">
      <span className="text-tiny text-ink-faint">Applied from your request</span>

      {live.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onClear(item.key)}
          title={'Remove the ' + item.key + ' filter'}
          className="inline-flex items-center gap-1.5 h-6 pl-2.5 pr-1.5 rounded-control
                     border border-border-strong bg-raised text-tiny font-medium text-ink
                     hover:border-ink hover:bg-surface transition-colors"
        >
          {item.label}
          <Icon name="close" size={11} className="text-ink-faint" />
        </button>
      ))}
    </div>
  );
}
