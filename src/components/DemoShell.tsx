import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Code2,
  Compass,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { DEMO_CATALOG, type DemoCatalogItem } from '@/data/demos';
import type { ProvenanceMode } from '@/lib/demoWorkerClient';
import { ConsentBanner } from '@/components/ConsentBanner';
import { Footer } from '@/components/Footer';
import { trackPortfolioEvent } from '@/lib/analytics';

export function ProvenanceBadge({
  mode,
  latencyMs,
}: {
  mode: ProvenanceMode;
  latencyMs?: number;
}) {
  const styles: Record<ProvenanceMode, { label: string; cls: string }> = {
    verified_preset: {
      label: 'Cached Verified Run',
      cls: 'border-[var(--demo-border)] bg-[var(--demo-surface-alt)] text-[var(--demo-fg)]',
    },
    live_gemini: {
      label: `Live Gemini${typeof latencyMs === 'number' ? ` · ${latencyMs}ms` : ''}`,
      cls: 'border-[var(--demo-accent)] bg-[var(--demo-accent-soft)] text-[var(--demo-accent-text)]',
    },
    edge_cache: {
      label: `Edge Cache${typeof latencyMs === 'number' ? ` · ${latencyMs}ms` : ''}`,
      cls: 'border-[var(--demo-success)] bg-[var(--demo-success-soft)] text-[var(--demo-success)]',
    },
    quota_fallback: {
      label: 'Quota Fallback · Deterministic Rules',
      cls: 'border-[var(--demo-warning)] bg-[var(--demo-warning-soft)] text-[var(--demo-warning)]',
    },
  };
  const current = styles[mode];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-[var(--font-mono)] text-[11px] font-medium ${current.cls}`}
    >
      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{current.label}</span>
    </span>
  );
}

export interface DemoShellProps {
  demo: DemoCatalogItem;
  underTheHoodTitle?: string;
  underTheHoodContent?: React.ReactNode;
  architectureHighlights?: string[];
  onStartGuidedTour?: () => void;
  onSkipGuidedTour?: () => void;
  children: React.ReactNode;
}

export function DemoShell({
  demo,
  underTheHoodTitle = 'Under the Hood · Architecture & Payloads',
  underTheHoodContent,
  architectureHighlights,
  onStartGuidedTour,
  onSkipGuidedTour,
  children,
}: DemoShellProps) {
  const [theme, setTheme] = React.useState<'light' | 'dark'>(demo.defaultTheme);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [welcomeOpen, setWelcomeOpen] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(`portfolio_demo_theme_${demo.slug}`);
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
      }
    } catch {
      /* ignore */
    }

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('modal') === '0' || window.location.hash.length > 1) {
        return;
      }
      const welcomedKey = `portfolio_demo_welcomed_${demo.slug}`;
      if (window.sessionStorage.getItem(welcomedKey) !== '1') {
        setWelcomeOpen(true);
      }
    } catch {
      setWelcomeOpen(true);
    }
  }, [demo.slug]);

  React.useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [menuOpen]);

  const markWelcomed = () => {
    try {
      window.sessionStorage.setItem(`portfolio_demo_welcomed_${demo.slug}`, '1');
    } catch {
      /* ignore */
    }
  };

  const handleStartTour = () => {
    markWelcomed();
    setWelcomeOpen(false);
    onStartGuidedTour?.();
    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: 'start_guided_tour',
      demo_id: demo.demoId,
      demo_action: 'tour_start',
      project_id: demo.projectId,
    });
  };

  const handleSkipTour = () => {
    markWelcomed();
    setWelcomeOpen(false);
    onSkipGuidedTour?.();
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      window.localStorage.setItem(`portfolio_demo_theme_${demo.slug}`, next);
    } catch {
      /* ignore */
    }
    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: `theme_${next}`,
      demo_id: demo.demoId,
      demo_action: 'theme_toggle',
      project_id: demo.projectId,
    });
  };

  const pillarIcons = [Compass, Lock, ShieldCheck] as const;

  return (
    <div
      data-demo-accent={demo.accent}
      data-demo-theme={theme}
      className="demo-workbench-root flex min-h-screen flex-col"
    >
      {/* Shared Portfolio Demo Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--demo-border)] bg-[var(--demo-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--demo-fg)] hover:text-[var(--demo-accent-text)]"
              aria-label="Ishraq Ahmad Home"
            >
              <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <rect x="1" y="1" width="30" height="30" rx="6" fill="#141210" stroke="#c4a574" strokeWidth="1.5" />
                <path
                  d="M10.5 22V10M15.5 22L19.5 10L23.5 22M16.8 18.2H22.2"
                  stroke="#c4a574"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-[var(--font-display)] text-base font-medium">Ishraq Ahmad</span>
            </a>

            <span className="text-[var(--demo-border)]" aria-hidden="true">
              /
            </span>

            <a
              href={`/projects/${demo.projectId}/`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1 text-xs font-medium text-[var(--demo-fg)] hover:border-[var(--demo-accent)] hover:text-[var(--demo-accent-text)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Case Study</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch Demo Dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
              >
                <span>Switch Demo (8)</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Portfolio interactive demos"
                  className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-1.5 shadow-2xl"
                >
                  <div className="px-2.5 py-1.5 font-[var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--demo-muted)]">
                    Interactive Solution Demos
                  </div>
                  {DEMO_CATALOG.map((item) => {
                    const isCurrent = item.slug === demo.slug;
                    return (
                      <a
                        key={item.slug}
                        href={`/demos/${item.slug}/`}
                        role="menuitem"
                        className={`flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium ${
                          isCurrent
                            ? 'bg-[var(--demo-accent-soft)] text-[var(--demo-accent-text)]'
                            : 'text-[var(--demo-fg)] hover:bg-[var(--demo-surface-alt)]'
                        }`}
                      >
                        <span className="truncate">{item.shortTitle}</span>
                        {isCurrent && (
                          <span className="ml-2 shrink-0 rounded border border-[var(--demo-accent)] px-1.5 py-0.5 font-[var(--font-mono)] text-[10px]">
                            Active
                          </span>
                        )}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setWelcomeOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
            >
              <Compass className="h-3.5 w-3.5 text-[var(--demo-accent-text)]" aria-hidden="true" />
              <span>Start Guide</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(true);
                trackPortfolioEvent('demo_interaction', {
                  event_category: 'demo_engagement',
                  event_label: 'open_under_the_hood',
                  demo_id: demo.demoId,
                  demo_action: 'drawer_open',
                  project_id: demo.projectId,
                });
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--demo-accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--demo-accent-fg)] hover:opacity-90"
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Under the Hood</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Calm Cold-Reader Context Strip */}
      <section className="border-b border-[var(--demo-border)] bg-[var(--demo-surface)]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--demo-accent)] bg-[var(--demo-accent-soft)] px-2.5 py-0.5 font-[var(--font-mono)] text-[11px] font-semibold text-[var(--demo-accent-text)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Zero Login · Interactive Workbench</span>
            </span>
            <span className="font-[var(--font-mono)] text-[11px] text-[var(--demo-muted)]">
              {demo.domainSubtitle}
            </span>
          </div>

          <h1 className="mt-3 font-[var(--font-display)] text-2xl font-medium tracking-tight text-[var(--demo-fg)] sm:text-4xl">
            {demo.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--demo-muted)]">
            <strong className="text-[var(--demo-fg)]">Situation:</strong> {demo.coldReaderSituation}{' '}
            <strong className="text-[var(--demo-fg)]">Why plain tools fail:</strong> {demo.coldReaderBottleneck}
          </p>
        </div>
      </section>

      {/* Workbench Content */}
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      {/* Welcome Briefing & Guided Walkthrough Modal */}
      <DialogPrimitive.Root
        open={welcomeOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            markWelcomed();
          }
          setWelcomeOpen(nextOpen);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs" />
          <DialogPrimitive.Content
            data-demo-accent={demo.accent}
            data-demo-theme={theme}
            className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-6 text-[var(--demo-fg)] shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5 pr-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--demo-accent)] bg-[var(--demo-accent-soft)] px-2.5 py-0.5 font-[var(--font-mono)] text-[11px] font-semibold text-[var(--demo-accent-text)]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{demo.welcomeBadge}</span>
                </span>
                <DialogPrimitive.Title className="font-[var(--font-display)] text-2xl font-medium tracking-tight text-[var(--demo-fg)] sm:text-3xl">
                  {demo.title}
                </DialogPrimitive.Title>
              </div>
              <DialogPrimitive.Close
                aria-label="Close welcome guide"
                className="cursor-pointer rounded-md p-1.5 text-[var(--demo-muted)] hover:bg-[var(--demo-surface-alt)] hover:text-[var(--demo-fg)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>

            <DialogPrimitive.Description className="mt-3 text-sm leading-relaxed text-[var(--demo-muted)]">
              {demo.welcomeSummary}
            </DialogPrimitive.Description>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {demo.welcomePillars.map((pillar, idx) => {
                const Icon = pillarIcons[idx] || ShieldCheck;
                return (
                  <div
                    key={pillar.title}
                    className="space-y-1.5 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5"
                  >
                    <Icon className="h-4 w-4 text-[var(--demo-accent-text)]" aria-hidden="true" />
                    <p className="text-xs font-semibold text-[var(--demo-fg)]">{pillar.title}</p>
                    <p className="text-xs leading-relaxed text-[var(--demo-muted)]">{pillar.detail}</p>
                  </div>
                );
              })}
            </div>

            {architectureHighlights && architectureHighlights.length > 0 && (
              <details className="mt-4 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-4 py-2.5 text-xs text-[var(--demo-muted)]">
                <summary className="cursor-pointer font-semibold text-[var(--demo-fg)]">
                  Implemented Engineering Safeguards ({architectureHighlights.length})
                </summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {architectureHighlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleStartTour}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--demo-accent)] px-5 py-3 text-sm font-semibold text-[var(--demo-accent-fg)] hover:opacity-90"
              >
                <span>{demo.tourCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleSkipTour}
                className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-4 py-3 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
              >
                Skip &amp; Explore Freely
              </button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Under the Hood Slide-Over Drawer */}
      <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs" />
          <DialogPrimitive.Content
            data-demo-accent={demo.accent}
            data-demo-theme={theme}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col overflow-y-auto border-l border-[var(--demo-border)] bg-[var(--demo-surface)] p-6 text-[var(--demo-fg)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--demo-border)] pb-4">
              <div>
                <p className="font-[var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--demo-accent-text)]">
                  Inspect Internals
                </p>
                <DialogPrimitive.Title className="mt-1 font-[var(--font-display)] text-xl font-medium">
                  {underTheHoodTitle}
                </DialogPrimitive.Title>
              </div>
              <DialogPrimitive.Close
                aria-label="Close Under the Hood drawer"
                className="cursor-pointer rounded-md p-1.5 text-[var(--demo-muted)] hover:bg-[var(--demo-surface-alt)] hover:text-[var(--demo-fg)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            <div className="mt-4 space-y-4 text-xs leading-relaxed">
              {underTheHoodContent || (
                <p className="text-[var(--demo-muted)]">
                  Select any scenario or run a sandbox test to inspect the sanitized inputs, deterministic rule trace, and structured JSON output here.
                </p>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Grounded Portfolio Footer & Privacy Controls */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <Footer />
        <ConsentBanner />
      </div>
    </div>
  );
}
