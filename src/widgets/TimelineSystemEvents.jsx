import { useMemo } from 'react';
import WidgetFrame from '../components/WidgetFrame';
import Badge, { severityTone, severityRail } from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { useDashboard } from '../hooks/useDashboard';
import { formatTime, formatRelativeTime, eventTypeLabel } from '../utils/format';
import { TODAY_START_MS } from '../utils/dataset';

/**
 * The platform event timeline - step 3 of the investigation.
 *
 * Ordering is the whole value of this widget. Events are shown newest first,
 * and every event whose `relatedFailureReason` matches the reason the root
 * cause analysis flagged is marked "linked". That is the visible connection
 * between "payments are timing out" and "the bank API got slow".
 */
export default function TimelineSystemEvents({ id, variant = 'default', density }) {
  const { events, rootCause } = useDashboard();
  const compact = variant === 'compact' || density === 'compact';
  const linkedReason = rootCause.found ? rootCause.reason : null;

  // Today's events, newest first. Older ones are not useful for triage.
  const visible = useMemo(() => {
    const todays = events.filter((event) => event.ms >= TODAY_START_MS);
    const sorted = [...todays].sort((a, b) => {
      // Events linked to the flagged failure come first - this widget is
      // called "related", so recency alone would bury the evidence under
      // whatever happened most recently.
      const aLinked = a.relatedFailureReason === linkedReason ? 0 : 1;
      const bLinked = b.relatedFailureReason === linkedReason ? 0 : 1;
      if (aLinked !== bLinked) return aLinked - bLinked;
      return b.ms - a.ms;
    });
    return sorted.slice(0, compact ? 8 : 14);
  }, [events, compact, linkedReason]);

  if (visible.length === 0) {
    return (
      <WidgetFrame id={id} title="Related system events">
        <EmptyState title="No events today" hint="The platform has been quiet." />
      </WidgetFrame>
    );
  }

  const linkedCount = visible.filter(
    (event) => event.relatedFailureReason === linkedReason
  ).length;

  return (
    <WidgetFrame
      id={id}
      title="Related system events"
      subtitle={
        linkedReason
          ? linkedCount + ' of ' + visible.length + ' linked to the flagged failure'
          : visible.length + " events today"
      }
      bodyClassName="p-0"
    >
      <ol className="overflow-auto divide-y divide-border" style={{ maxHeight: compact ? 260 : 380 }}>
        {visible.map((event) => {
          const linked = event.relatedFailureReason === linkedReason;
          return (
            <li key={event.id} className={'px-4 py-3 ' + (linked ? 'bg-raised' : '')}>
              <div className={severityRail(event.severity)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-small font-semibold text-ink">{event.title}</span>
                      <Badge tone={severityTone(event.severity)}>{event.severity}</Badge>
                      {linked ? <Badge tone="danger">linked</Badge> : null}
                    </div>
                    <p className="text-tiny text-ink-muted mt-1">{event.description}</p>
                    <p className="text-micro text-ink-faint mt-1.5 uppercase tracking-wider">
                      {event.affectedService} &middot; {eventTypeLabel(event.eventType)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-tiny font-medium text-ink tabular-nums">
                      {formatTime(event.ms)}
                    </p>
                    <p className="text-micro text-ink-faint">{formatRelativeTime(event.ms)}</p>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </WidgetFrame>
  );
}
