import Icon from './ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import { DEFAULT_FILTERS } from '../utils/metrics';
import { reasonLabel, methodLabel } from '../utils/format';

/** Below this, a page of charts is mostly empty boxes and is worth warning about. */
const TOO_FEW = 5;

/** Human wording for a filter value, so a chip never reads "gateway_timeout". */
function describe(key, value) {
  if (key === 'method') return methodLabel(value);
  if (key === 'reason') return reasonLabel(value);
  if (key === 'range') return value === 'today' ? 'Today' : 'Last 7 days';
  if (key === 'status') return value.charAt(0).toUpperCase() + value.slice(1);
  return value; // region and merchant are already readable
}

/**
 * "Only 3 transactions match these filters."
 *
 * Stacking filters is easy - a method, a region, a reason and today - and the
 * result is a page of charts with nothing in them. That looks like the app is
 * broken rather than like the question was too narrow, so say which it is and
 * put the way out right next to the problem: one button per active filter.
 *
 * It only appears when there IS a filter to remove. A genuinely quiet period
 * is not an error and needs no notice.
 */
export default function FilterNotice() {
  const { rows, filters, setFilter } = useDashboard();

  if (rows.length >= TOO_FEW) return null;

  // Every filter the operator has moved away from its default.
  const active = [];
  for (const key of Object.keys(DEFAULT_FILTERS)) {
    if (filters[key] !== DEFAULT_FILTERS[key]) {
      active.push({ key, label: describe(key, filters[key]) });
    }
  }

  if (active.length === 0) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-x-3 gap-y-2 flex-wrap rounded-card border border-warning-line/40
                 bg-warning-bg px-3.5 py-2.5"
    >
      <span className="text-warning-fg shrink-0">
        <Icon name="info" size={15} />
      </span>
      <p className="text-small text-ink">
        {/* "Only 0 transactions" is not how a person says it. */}
        {rows.length === 0
          ? 'No transactions match these filters.'
          : `Only ${rows.length} ` +
            (rows.length === 1 ? 'transaction matches' : 'transactions match') +
            ' these filters.'}{' '}
        Remove a filter to see more.
      </p>

      {active.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => setFilter(item.key, DEFAULT_FILTERS[item.key])}
          className="inline-flex items-center gap-1.5 h-6 pl-2.5 pr-1.5 rounded-control
                     border border-border-strong bg-surface text-tiny font-medium text-ink
                     hover:border-ink transition-colors"
        >
          {item.label}
          <Icon name="close" size={11} className="text-ink-faint" />
        </button>
      ))}
    </div>
  );
}
