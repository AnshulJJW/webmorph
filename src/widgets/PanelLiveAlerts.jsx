import { useMemo } from 'react';
import WidgetFrame from '../components/WidgetFrame';
import Badge, { severityTone, severityRail } from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Icon from '../components/ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import { eventsSince } from '../utils/metrics';
import { formatRelativeTime, formatTime } from '../utils/format';

/**
 * Live alerts - critical and warning events from the last 24 hours.
 *
 * This is the widget tagged "urgent" in the registry, which is why the layout
 * engine lifts it to the top of the page whenever urgency words are detected,
 * even in a mode that would normally bury it.
 *
 * variant "wide" is used by the incident console, where it spans the full width
 * and lays alerts out in two columns.
 */
export default function PanelLiveAlerts({ id, variant = 'default', density }) {
  const { events } = useDashboard();
  const wide = variant === 'wide';

  const alerts = useMemo(() => {
    const recent = eventsSince(events, 24);
    return recent.filter((event) => event.severity !== 'info');
  }, [events]);

  const criticals = alerts.filter((event) => event.severity === 'critical').length;

  if (alerts.length === 0) {
    return (
      <WidgetFrame id={id} title="Live alerts">
        <EmptyState title="No open alerts" hint="Nothing critical in the last 24 hours." />
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame
      id={id}
      title="Live alerts"
      subtitle={'Last 24 hours'}
      actions={
        <span className="flex items-center gap-1.5 text-tiny font-semibold text-danger-fg">
          <Icon name="alert" size={13} />
          {criticals} critical
        </span>
      }
      bodyClassName="p-0"
    >
      <ul
        className={
          'overflow-auto ' + (wide ? 'grid grid-cols-1 lg:grid-cols-2 gap-px bg-border' : 'divide-y divide-border')
        }
        style={{ maxHeight: wide ? 220 : 260 }}
      >
        {alerts.slice(0, wide ? 6 : 8).map((event) => (
          <li key={event.id} className={'px-4 py-2.5 bg-surface'}>
            <div className={severityRail(event.severity)}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-small font-semibold text-ink truncate">
                      {event.title}
                    </span>
                    <Badge tone={severityTone(event.severity)}>{event.severity}</Badge>
                  </div>
                  <p className="text-tiny text-ink-muted mt-0.5 line-clamp-2">
                    {event.description}
                  </p>
                  <p className="text-micro text-ink-faint mt-1 uppercase tracking-wider">
                    {event.affectedService}
                  </p>
                </div>
                <span className="text-micro text-ink-faint shrink-0 tabular-nums">
                  {formatRelativeTime(event.ms)}
                  <span className="block text-ink-faint">{formatTime(event.ms)}</span>
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </WidgetFrame>
  );
}
