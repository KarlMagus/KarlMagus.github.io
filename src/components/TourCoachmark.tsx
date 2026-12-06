import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';

export interface CoachmarkStep {
  badge: string;
  title: string;
  instruction: string;
  completedHint: string;
}

export interface TourCoachmarkProps {
  visible: boolean;
  step: CoachmarkStep;
  stepIndex: number;
  totalSteps: number;
  interacted: boolean;
  finalCtaLabel?: string;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onReopen: () => void;
}

export function TourCoachmark({
  visible,
  step,
  stepIndex,
  totalSteps,
  interacted,
  finalCtaLabel = 'Open Live Sandbox',
  onPrev,
  onNext,
  onClose,
  onReopen,
}: TourCoachmarkProps) {
  if (!visible) {
    return (
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onReopen}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--demo-accent)] bg-[var(--demo-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-accent-text)] hover:opacity-90"
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Show Interactive Tour Guide ({totalSteps} Steps)</span>
        </button>
      </div>
    );
  }

  const isLast = stepIndex === totalSteps - 1;

  return (
    <aside
      aria-label="Interactive walkthrough guide"
      data-testid="tour-coachmark"
      className="rounded-xl border border-[var(--demo-accent)] bg-[var(--demo-surface)] p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--demo-accent)] text-[var(--demo-accent-fg)]">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-[var(--font-mono)] text-[11px] font-semibold ${
                  interacted
                    ? 'border-[var(--demo-success)] bg-[var(--demo-success-soft)] text-[var(--demo-success)]'
                    : 'border-[var(--demo-accent)] bg-[var(--demo-accent-soft)] text-[var(--demo-accent-text)]'
                }`}
              >
                {interacted ? `Completed · ${step.badge}` : step.badge}
              </span>
              <span className="font-[var(--font-mono)] text-[11px] text-[var(--demo-muted)]">
                Guide {stepIndex + 1} of {totalSteps}
              </span>
            </div>
            <h2 className="font-[var(--font-display)] text-base font-medium text-[var(--demo-fg)] sm:text-lg">
              {step.title}
            </h2>
            <p className="max-w-3xl text-xs leading-relaxed text-[var(--demo-muted)] sm:text-sm">
              {step.instruction}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Hide interactive guide"
          className="cursor-pointer rounded-md p-1.5 text-[var(--demo-muted)] hover:bg-[var(--demo-surface-alt)] hover:text-[var(--demo-fg)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {interacted && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--demo-success)] bg-[var(--demo-success-soft)] px-3 py-2 text-xs font-medium text-[var(--demo-fg)]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--demo-success)]" aria-hidden="true" />
          <span>{step.completedHint}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--demo-border)] pt-3">
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={onPrev}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <span className="font-[var(--font-mono)] text-[11px] font-medium text-[var(--demo-muted)]">
          Step {stepIndex + 1} / {totalSteps}
        </span>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--demo-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--demo-accent-fg)] hover:opacity-90"
        >
          <span>{isLast ? finalCtaLabel : 'Next Step'}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
