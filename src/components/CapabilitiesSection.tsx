import { ChevronDown } from 'lucide-react';
import { CAPABILITY_PILLARS } from '@/data/capabilities';

export function CapabilitiesSection() {
  return (
    <section id="skills" className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="mb-2 font-[var(--font-mono)] text-xs font-medium uppercase tracking-widest text-[var(--accent-bright)]">
            Cross-Functional Breadth
          </p>
          <h2 className="font-[var(--font-display)] text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Capabilities &amp; Expertise
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
            Practical breadth spanning opportunity analysis, workflow automation, AI engineering, enterprise
            integrations, data intelligence, and staff enablement.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {CAPABILITY_PILLARS.map((pillar) => (
            <div
              key={pillar.id}
              id={pillar.id}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors hover:border-[var(--border-bold)]"
            >
              <div className="flex items-center gap-3">
                <span className="font-[var(--font-mono)] text-xs font-semibold text-[var(--accent-bright)]">
                  {pillar.num}
                </span>
                <h3 className="font-[var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                  {pillar.title}
                </h3>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">{pillar.summary}</p>

              <details className="group mt-3 border-t border-[var(--border-subtle)] pt-2.5">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-[var(--font-mono)] text-xs font-medium text-[var(--accent-bright)] hover:text-[var(--text-primary)]">
                  <span>Tools &amp; stack</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 font-[var(--font-mono)] text-xs leading-relaxed text-[var(--text-muted)]">
                  {pillar.tools}
                </p>
              </details>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
