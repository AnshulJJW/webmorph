import Button from './ui/Button';
import Icon from './ui/Icon';
import { INTENT_META, INTENTS } from '../engine/intent';

/**
 * The top bar: identity on the left, global controls on the right.
 *
 * On screens under 640px the button labels disappear and only the icons
 * remain - that is the "collapsed navigation" the brief asks for, done without
 * a second mobile-only component to keep in sync.
 */
export default function AppHeader({
  layout,
  accessibility,
  onToggleAccessibility,
  onOpenExplain,
  onReset,
}) {
  const meta = INTENT_META[layout.mode];
  const isOverview = layout.mode === INTENTS.OVERVIEW;

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-border">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
        {/* Identity. Three bars in the product's own three colours, and in
            its own proportions: most traffic is ordinary (navy), some warns
            (amber), a little is critical (red). */}
        <div className="flex items-center gap-2.5 shrink-0">
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <rect x="1" y="9" width="5" height="12" fill="#D92D20" />
            <rect x="8.5" y="4" width="5" height="17" fill="#D97706" />
            <rect x="16" y="1" width="5" height="20" fill="#1E3A5F" className="logo-data" />
          </svg>
          <div className="leading-tight">
            <p className="text-small font-semibold text-ink">WebMorph</p>
            <p className="text-tiny text-ink-faint hidden sm:block">
              Payments operations
            </p>
          </div>
        </div>

        {/* Current mode, so it is always obvious which workspace you are in. */}
        <div className="hidden md:flex items-center gap-2 ml-2 pl-3 border-l border-border min-w-0">
          <span className="label-caps">Mode</span>
          <span className="text-small font-medium text-ink truncate">{meta.label}</span>
          <span className="text-tiny text-ink-faint tabular-nums">
            {layout.explain.confidence}%
          </span>
          {layout.urgent ? <span className="badge badge--danger">urgent</span> : null}
        </div>

        <div className="flex items-center gap-1.5 ml-auto">
          <Button
            size="sm"
            variant={accessibility ? 'primary' : 'secondary'}
            onClick={onToggleAccessibility}
            aria-pressed={accessibility}
            title="Larger text, stronger contrast, fewer widgets, no motion"
          >
            <Icon name="text" size={14} className="sm:hidden" />
            <span className="hidden sm:inline">Accessibility</span>
          </Button>

          <Button size="sm" onClick={onOpenExplain} title="Explain the current layout">
            <Icon name="info" size={14} className="sm:hidden" />
            <span className="hidden sm:inline">Why this layout?</span>
          </Button>

          <Button
            size="sm"
            variant="primary"
            onClick={onReset}
            disabled={isOverview}
            title="Return to the default overview"
          >
            <Icon name="refresh" size={14} />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
