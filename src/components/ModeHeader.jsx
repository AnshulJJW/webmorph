import Badge from './ui/Badge';
import IncidentActions from './IncidentActions';
import { useDashboard } from '../hooks/useDashboard';
import { formatDateTime, formatPercent, reasonLabel } from '../utils/format';
import { eventsSince } from '../utils/metrics';

/**
 * The page header - and it is genuinely different per mode.
 *
 * This is where a lot of the "it feels like a different product" comes from.
 * The incident console gets a dark severity band with live actions; the sales
 * report gets a document masthead with a generated-at line; the investigation
 * gets the subject of the investigation. Same app, different screen.
 */
export default function ModeHeader() {
  const { layout, rootCause, events, summary } = useDashboard();

  if (layout.shell === 'console') return <ConsoleHeader events={events} rootCause={rootCause} />;
  if (layout.shell === 'report') return <ReportHeader layout={layout} summary={summary} />;
  if (layout.shell === 'investigation')
    return <InvestigationHeader layout={layout} rootCause={rootCause} />;

  return <StandardHeader layout={layout} />;
}

/* --- Overview and comparison ---------------------------------------- */

function StandardHeader({ layout }) {
  return (
    <div className="flex items-end justify-between gap-4 flex-wrap">
      <div>
        <h1 className="text-lead font-semibold text-ink">{layout.title}</h1>
        <p className="text-small text-ink-muted mt-0.5">{layout.subtitle}</p>
      </div>
      {layout.shell === 'comparison' ? (
        <p className="text-tiny text-ink-faint max-w-sm">
          Every column is computed from the same filtered set, so the numbers are
          directly comparable.
        </p>
      ) : null}
    </div>
  );
}

/* --- Sales report: a document masthead ------------------------------ */

function ReportHeader({ layout, summary }) {
  return (
    <header className="border-b border-border pb-4">
      <p className="label-caps">Revenue report</p>
      <div className="flex items-end justify-between gap-4 flex-wrap mt-1">
        <div>
          <h1 className="text-metric-md font-semibold text-ink leading-tight">{layout.title}</h1>
          <p className="text-small text-ink-muted mt-1">{layout.subtitle}</p>
        </div>
        <dl className="text-tiny text-ink-muted text-right">
          <div className="flex gap-2 justify-end">
            <dt className="text-ink-faint">Generated</dt>
            <dd className="font-medium text-ink">{formatDateTime(Date.now())}</dd>
          </div>
          <div className="flex gap-2 justify-end">
            <dt className="text-ink-faint">Currency</dt>
            <dd className="font-medium text-ink">INR</dd>
          </div>
          <div className="flex gap-2 justify-end">
            <dt className="text-ink-faint">Success rate</dt>
            <dd className="font-medium text-ink">{formatPercent(summary.successRate)}</dd>
          </div>
        </dl>
      </div>
    </header>
  );
}

/* --- Investigation: name the subject -------------------------------- */

function InvestigationHeader({ layout, rootCause }) {
  return (
    <div className="flex items-end justify-between gap-4 flex-wrap">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lead font-semibold text-ink">{layout.title}</h1>
          {/* With a reason filter the badge names the operator's choice; with
              none it names whatever the engine found to be worst today. */}
          {rootCause.found ? (
            <Badge tone="danger">
              {(rootCause.focused ? '' : 'Top issue: ') + reasonLabel(rootCause.reason)}
            </Badge>
          ) : null}
        </div>
        <p className="text-small text-ink-muted mt-0.5">{layout.subtitle}</p>
      </div>
    </div>
  );
}

/* --- Incident console: a severity band ------------------------------ */

function ConsoleHeader({ events, rootCause }) {
  // Count over the same 24-hour window the alerts panel uses, so the two
  // numbers on this screen can never disagree.
  const recent = eventsSince(events, 24);
  const counts = {
    critical: recent.filter((event) => event.severity === 'critical').length,
    warning: recent.filter((event) => event.severity === 'warning').length,
  };

  return (
    <header className="rounded-card border border-danger-line/40 bg-[#231317] px-4 py-3.5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lead font-semibold text-console-text">Active incident</h1>
            <span className="badge badge--danger">{counts.critical} critical</span>
            <span className="badge badge--warning">{counts.warning} warning</span>
          </div>
          <p className="text-small text-console-muted mt-1">
              {rootCause.found ? (
                <>
                  {reasonLabel(rootCause.reason)} failures are{' '}
                  <span className="font-semibold text-console-text">
                    {rootCause.multiplier && Number.isFinite(rootCause.multiplier)
                      ? rootCause.multiplier.toFixed(1) + 'x'
                      : 'well above'}
                  </span>{' '}
                  the 6-day baseline
                  {rootCause.primaryEvent ? (
                    <> &middot; suspected cause: {rootCause.primaryEvent.title}</>
                  ) : null}
                </>
              ) : (
                'No anomaly detected against the 6-day baseline.'
              )}
          </p>
        </div>

        <IncidentActions />
      </div>
    </header>
  );
}
