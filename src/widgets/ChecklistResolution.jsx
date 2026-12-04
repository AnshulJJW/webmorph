import WidgetFrame from '../components/WidgetFrame';
import Button from '../components/ui/Button';
import Icon from '../components/ui/Icon';
import { useDashboard } from '../hooks/useDashboard';
import { resolutionSteps } from '../utils/metrics';
import { reasonLabel } from '../utils/format';

/**
 * Resolution checklist - step 4 of the investigation.
 *
 * The steps are not generic advice: resolutionSteps() returns a different
 * playbook per failure reason, so a gateway timeout gets infrastructure steps
 * and an insufficient-funds spike gets "no infrastructure action needed".
 *
 * Tick state is saved in localStorage through the dashboard context, so the
 * checklist survives a page reload - which is the point of a checklist.
 */
export default function ChecklistResolution({ id, density }) {
  const { rootCause, checklist, toggleStep, resetChecklist } = useDashboard();

  const reason = rootCause.found ? rootCause.reason : 'gateway_timeout';
  const steps = resolutionSteps(reason);
  const doneCount = steps.filter((step) => checklist[reason + ':' + step.id]).length;
  const progress = Math.round((doneCount / steps.length) * 100);

  return (
    <WidgetFrame
      id={id}
      title="Resolution checklist"
      subtitle={'Playbook for ' + reasonLabel(reason).toLowerCase()}
      actions={
        doneCount > 0 ? (
          <Button size="sm" variant="ghost" onClick={() => resetChecklist(reason)}>
            <Icon name="refresh" size={13} />
            Reset
          </Button>
        ) : null
      }
    >
      <div className="flex flex-col gap-3">
        {/* Progress meter */}
        <div>
          <div className="flex items-center justify-between text-tiny mb-1.5">
            <span className="font-medium text-ink">
              {doneCount} of {steps.length} done
            </span>
            <span className="text-ink-muted tabular-nums">{progress}%</span>
          </div>
          <div className="h-1.5 rounded-pill bg-canvas overflow-hidden">
            <div
              className="h-full rounded-pill bg-brand-500 transition-all duration-300"
              style={{ width: Math.max(2, progress) + '%' }}
            />
          </div>
        </div>

        <ul className="flex flex-col gap-1">
          {steps.map((step) => {
            const key = reason + ':' + step.id;
            const done = Boolean(checklist[key]);
            return (
              <li key={step.id}>
                <label
                  className={
                    'flex items-start gap-2.5 rounded-control px-2 py-2 cursor-pointer hover:bg-raised ' +
                    (done ? 'opacity-60' : '')
                  }
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleStep(key)}
                    className="mt-0.5 w-4 h-4 accent-brand-500 shrink-0 cursor-pointer"
                  />
                  <span className="min-w-0">
                    <span
                      className={
                        'block text-small text-ink ' + (done ? 'line-through' : 'font-medium')
                      }
                    >
                      {step.text}
                    </span>
                    <span className="block text-micro text-ink-faint uppercase tracking-wider mt-0.5">
                      {step.owner}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        {doneCount === steps.length ? (
          <p className="flex items-center gap-1.5 text-tiny font-medium text-success-fg">
            <Icon name="check" size={14} />
            All steps complete - ready to close the incident.
          </p>
        ) : null}
      </div>
    </WidgetFrame>
  );
}
