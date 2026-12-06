import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Code2,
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
  children: React.ReactNode;
}

export function DemoShell({
  demo,
  underTheHoodTitle = 'Under the Hood · Architecture & Payloads',
  underTheHoodContent,
  architectureHighlights,
  children,
}: DemoShellProps) {
  const [theme, setTheme] = React.useState<'light' | 'dark'>(demo.defaultTheme);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [overviewOpen, setOverviewOpen] = React.useState(false);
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
                        className={`flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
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
              onClick={() => setOverviewOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Overview</span>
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

      {/* Overview Modal */}
      <DialogPrimitive.Root open={overviewOpen} onOpenChange={setOverviewOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs" />
          <DialogPrimitive.Content
            data-demo-accent={demo.accent}
            data-demo-theme={theme}
            className="fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-6 text-[var(--demo-fg)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-[var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--demo-accent-text)]">
                  System Overview
                </p>
                <DialogPrimitive.Title className="mt-1 font-[var(--font-display)] text-xl font-medium">
                  {demo.title}
                </DialogPrimitive.Title>
              </div>
              <DialogPrimitive.Close
                aria-label="Close overview dialog"
                className="cursor-pointer rounded-md p-1.5 text-[var(--demo-muted)] hover:bg-[var(--demo-surface-alt)] hover:text-[var(--demo-fg)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-[var(--demo-muted)]">
              <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-4">
                <p className="font-semibold text-[var(--demo-fg)]">Real-World Workflow Split</p>
                <p className="mt-1">
                  Messy Unstructured Input -&gt; Client PII Masking -&gt; AI Perception / Extraction -&gt; Deterministic Code Gate -&gt; Human Sign-Off / Target Action.
                </p>
              </div>
              <p>
                <strong className="text-[var(--demo-fg)]">Operational Context:</strong> {demo.coldReaderSituation}
              </p>
              <p>
                <strong className="text-[var(--demo-fg)]">Bottleneck Addressed:</strong> {demo.coldReaderBottleneck}
              </p>
              {architectureHighlights && architectureHighlights.length > 0 && (
                <div>
                  <p className="font-semibold text-[var(--demo-fg)]">Implemented Safeguards</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {architectureHighlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-xs">
                {demo.hasLiveWorker
                  ? 'Guided scenario tabs load instant verified baselines (0 API quota); the Sandbox tab runs local PII redaction before calling the guarded Gemini endpoint with automatic deterministic fallback if offline or rate-limited.'
                  : 'All calculations, overlays, and structured payloads execute 100% deterministically in your browser using synthetic test inputs.'}
              </p>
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
