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
            <details
              key={pillar.id}
              id={pillar.id}
              open
              className="group rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors hover:border-[var(--border-bold)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-[var(--font-mono)] text-xs font-semibold text-[var(--accent-bright)]">
                    {pillar.num}
                  </span>
                  <h3 className="font-[var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                    {pillar.title}
                  </h3>
                </div>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>

              <div className="mt-3 space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{pillar.summary}</p>
                <p className="font-[var(--font-mono)] text-xs leading-relaxed text-[var(--text-muted)]">
                  {pillar.tools}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
