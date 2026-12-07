export function HeroGraphic() {
  const proofStats = [
    { value: '2', label: 'Live SaaS Products', detail: 'quizentia.com & compelion.com' },
    { value: '8', label: 'Interactive Demos', detail: 'Try workflows in browser' },
    { value: '16', label: 'Documented Builds', detail: 'Scope to team handover' },
  ];

  const stages = [
    {
      num: '01',
      title: 'Scope the Bottleneck',
      desc: 'Map where manual work, handoffs, or approvals break down.',
    },
    {
      num: '02',
      title: 'Build vs. Buy Check',
      desc: 'Weigh cost, privacy, and risk before writing a line of code.',
    },
    {
      num: '03',
      title: 'Build & Integrate',
      desc: 'Ship the AI workflow, API, or internal app end to end.',
    },
    {
      num: '04',
      title: 'Roll Out & Hand Over',
      desc: 'Train the team, leave plain-language guides, and measure use.',
    },
  ];

  return (
    <figure className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <span className="font-[var(--font-mono)] text-xs font-medium uppercase tracking-wider text-[var(--accent-bright)]">
          Proof &amp; Delivery Flow
        </span>
        <span className="font-[var(--font-mono)] text-xs text-[var(--text-muted)]">
          Tool-Agnostic Ownership
        </span>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        {proofStats.map((stat) => (
          <a
            key={stat.label}
            href="#projects"
            className="group rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 transition-colors hover:border-[var(--accent-border)]"
          >
            <p className="font-[var(--font-display)] text-2xl font-medium leading-none text-[var(--accent-bright)]">
              {stat.value}
            </p>
            <p className="mt-1.5 text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-bright)]">
              {stat.label}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">{stat.detail}</p>
          </a>
        ))}
      </div>

      <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {stages.map((stage) => (
          <li
            key={stage.num}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3"
          >
            <div className="mb-1 flex items-center gap-2">
              <span className="font-[var(--font-mono)] text-xs font-semibold text-[var(--accent-bright)]">
                {stage.num}
              </span>
              <span className="font-[var(--font-display)] text-base font-medium text-[var(--text-primary)]">
                {stage.title}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{stage.desc}</p>
          </li>
        ))}
      </ol>

      <figcaption className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs leading-relaxed text-[var(--text-muted)]">
        I choose process fixes or standard automation whenever AI is not the right answer.
      </figcaption>
    </figure>
  );
}
