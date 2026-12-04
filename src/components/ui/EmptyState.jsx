/**
 * Shown whenever a widget has no rows to display - usually because the filters
 * are too narrow. Always offers a reason, never just "no data".
 */
export default function EmptyState({ title = 'Nothing to show', hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-10 gap-1.5">
      <div className="w-8 h-8 rounded-control border border-dashed border-border-strong decorative" />
      <p className="text-small font-medium text-ink mt-1">{title}</p>
      {hint ? <p className="text-tiny text-ink-muted max-w-xs">{hint}</p> : null}
      {action}
    </div>
  );
}
