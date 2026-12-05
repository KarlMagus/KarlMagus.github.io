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
    <figure className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <span className="font-[var(--font-mono)] text-xs font-medium uppercase tracking-wider text-[var(--accent-bright)]">
          Implementation Lifecycle
        </span>
        <span className="font-[var(--font-mono)] text-xs text-[var(--text-muted)]">
          Technology-Agnostic Delivery
        </span>
      </div>

      <svg
        viewBox="0 0 480 64"
        fill="none"
        className="mb-4 w-full"
        role="img"
        aria-label="Four-stage business implementation flow: Discover, Evaluate, Implement, Realise Value"
      >
        <line x1="54" y1="32" x2="426" y2="32" stroke="#3d3832" strokeWidth="1.5" strokeDasharray="4 4" />
        {[
          { x: 54, label: '01' },
          { x: 178, label: '02' },
          { x: 302, label: '03' },
          { x: 426, label: '04' },
        ].map((node) => (
          <g key={node.label}>
            <circle cx={node.x} cy="32" r="20" fill="#141210" stroke="#c4a574" strokeWidth="1.5" />
            <text
              x={node.x}
              y="36"
              textAnchor="middle"
              fill="#e7e2d9"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {stages.map((stage) => (
          <li
            key={stage.num}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5"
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
        Approach adapts to each business context, choosing process fixes or standard automation whenever AI is not the right answer.
      </figcaption>
    </figure>
  );
}
