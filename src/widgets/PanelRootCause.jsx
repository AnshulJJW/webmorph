import WidgetFrame from '../components/WidgetFrame';
import Badge, { severityTone } from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Icon from '../components/ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import { INTENTS } from '../engine/intent';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatTime,
  reasonLabel,
  methodLabel,
} from '../utils/format';

/**
 * Root cause summary.
 *
 * This widget renders whatever detectRootCause() in src/utils/metrics.js found.
 * It contains no knowledge of gateway timeouts or bank APIs - if tomorrow's
 * data had a fraud-check spike instead, this panel would describe that, with
 * the same words and the same numbers recomputed.
 *
 * Note that the analysis always runs on the UNFILTERED week of data. A baseline
 * has to be a baseline: if it moved every time you changed a filter it would
 * not be a comparison any more.
 */
export default function PanelRootCause({ id, variant = 'default', density }) {
  const { rootCause, setFilter, goToIntent, layout } = useDashboard();
  const compact = variant === 'compact' || density === 'compact';

  if (!rootCause.found) {
    return (
      <WidgetFrame id={id} title="Root cause summary">
        <EmptyState
          title="Nothing abnormal today"
          hint="No failure reason is above its 6-day baseline, so there is nothing to explain."
        />
      </WidgetFrame>
    );
  }

  const cause = rootCause;
  const multiplier =
    cause.multiplier && Number.isFinite(cause.multiplier)
      ? cause.multiplier.toFixed(1) + 'x'
      : 'new today';

  const stats = [
    { label: 'Today', value: formatNumber(cause.todayCount) },
    { label: 'Normal day', value: cause.baselinePerDay.toFixed(1) },
    { label: 'Increase', value: multiplier },
    { label: 'Share of failures', value: formatPercent(cause.shareOfTodayFailures, 0) },
    { label: 'Value at risk', value: formatCurrency(Math.round(cause.impactedAmount)) },
  ];

  const visibleStats = compact ? stats.slice(0, 4) : stats;

  return (
    <WidgetFrame
      id={id}
      title="Root cause summary"
      subtitle="Today compared with the previous six days"
    >
      <div className="flex flex-col gap-4">
        {/* The finding, in one sentence. */}
        <div>
          <span className="text-lead font-semibold text-ink">{reasonLabel(cause.reason)}</span>
          <p className="text-small text-ink-muted mt-1.5">
            {formatNumber(cause.todayCount)}{' '}
            {cause.todayCount === 1 ? 'failure' : 'failures'} today against a baseline of{' '}
            {cause.baselinePerDay.toFixed(1)} per day
            {/* One failure has no window, so say "at 15:01" rather than
                "between 15:01 and 15:01". */}
            {cause.windowStartMs && cause.windowStartMs === cause.windowEndMs ? (
              <>
                , at{' '}
                <span className="font-medium text-ink">{formatTime(cause.windowStartMs)}</span>
              </>
            ) : cause.windowStartMs ? (
              <>
                , concentrated between{' '}
                <span className="font-medium text-ink">{formatTime(cause.windowStartMs)}</span> and{' '}
                <span className="font-medium text-ink">{formatTime(cause.windowEndMs)}</span>
              </>
            ) : null}
            .
          </p>
        </div>

        {/* The numbers behind it. */}
        <dl
          className={
            'grid gap-px bg-border rounded-card overflow-hidden border border-border ' +
            (compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5')
          }
        >
          {visibleStats.map((stat) => (
            <div key={stat.label} className="bg-surface px-3 py-2.5">
              <dt className="label-caps">{stat.label}</dt>
              <dd className="metric-value text-metric-sm mt-0.5">{stat.value}</dd>
            </div>
          ))}
        </dl>

        {/* The platform event that most likely explains it. */}
        {cause.primaryEvent ? (
          <div className="rounded-card border border-border bg-raised p-3">
            <p className="label-caps mb-1.5">Suspected cause</p>
            <div className="flex items-start gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-small font-semibold text-ink">
                    {cause.primaryEvent.title}
                  </span>
                  <Badge tone={severityTone(cause.primaryEvent.severity)}>
                    {cause.primaryEvent.severity}
                  </Badge>
                  <span className="text-tiny text-ink-faint tabular-nums">
                    {formatTime(cause.primaryEvent.ms)}
                  </span>
                </div>
                <p className="text-tiny text-ink-muted mt-1">{cause.primaryEvent.description}</p>
                <p className="font-mono text-micro text-ink-faint mt-1.5">
                  {cause.primaryEvent.affectedService} &middot; {cause.events.length} linked event
                  {cause.events.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Where it is concentrated, plus the next action. */}
        {!compact ? (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-tiny text-ink-muted">
              Most affected: <span className="font-medium text-ink">{methodLabel(cause.topMethod)}</span>{' '}
              payments in the <span className="font-medium text-ink">{cause.topRegion}</span> region.
            </p>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setFilter('reason', cause.reason)}>
                Filter to this reason
              </Button>
              {layout.mode !== INTENTS.INVESTIGATE_FAILURES ? (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => goToIntent(INTENTS.INVESTIGATE_FAILURES)}
                >
                  Open investigation
                  <Icon name="chevronRight" size={13} />
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </WidgetFrame>
  );
}
