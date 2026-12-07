export function HeroGraphic() {
  const stages = [
    {
      num: '01',
      title: 'Discover',
      desc: 'Understand business processes and operational challenges.',
    },
    {
      num: '02',
      title: 'Evaluate',
      desc: 'Assess opportunities, feasibility, cost and risk objectively.',
    },
    {
      num: '03',
      title: 'Implement',
      desc: 'Select, build and integrate appropriate technologies independently.',
    },
    {
      num: '04',
      title: 'Realise Value',
      desc: 'Support adoption, evaluate effectiveness and refine in use.',
    },
  ];

  return (
    <figure className="border-t border-[var(--border-subtle)] pt-8 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
        <span className="font-[var(--font-mono)] text-xs font-medium uppercase tracking-widest text-[var(--accent-bright)]">
          Implementation Lifecycle
        </span>
        <span className="font-[var(--font-mono)] text-xs text-[var(--text-muted)]">
          Technology-Agnostic Delivery
        </span>
      </div>

      <ol className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
        {stages.map((stage) => (
          <li key={stage.num} className="grid grid-cols-[2.25rem_1fr] items-baseline gap-3 py-4">
            <span className="font-[var(--font-mono)] text-xs font-semibold text-[var(--accent-bright)]">
              {stage.num}
            </span>
            <div>
              <p className="font-[var(--font-display)] text-lg font-medium leading-snug text-[var(--text-primary)]">
                {stage.title}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{stage.desc}</p>
            </div>
          </li>
        ))}
      </ol>

      <figcaption className="pt-4 text-xs leading-relaxed text-[var(--text-muted)]">
        Approach adapts to each business context, choosing process fixes or standard automation whenever AI is not the right answer.
      </figcaption>
    </figure>
  );
}
