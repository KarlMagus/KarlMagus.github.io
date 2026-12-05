import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import { CAPABILITY_PILLARS } from '@/data/capabilities';
import { getDemoIdFromUrl, getProjectById, PORTFOLIO_PROJECTS, type ProjectRecord } from '@/data/projects';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ConsentBanner } from '@/components/ConsentBanner';
import { trackPortfolioEvent } from '@/lib/analytics';

interface ProjectDetailPageProps {
  project: ProjectRecord;
}

export function ProjectDetailPage({ project }: ProjectDetailPageProps) {
  const index = PORTFOLIO_PROJECTS.findIndex((p) => p.id === project.id);
  const prevProject = PORTFOLIO_PROJECTS[(index - 1 + PORTFOLIO_PROJECTS.length) % PORTFOLIO_PROJECTS.length];
  const nextProject = PORTFOLIO_PROJECTS[(index + 1) % PORTFOLIO_PROJECTS.length];
  const relatedProjects = project.relatedIds
    .map((id) => getProjectById(id))
    .filter((p): p is ProjectRecord => Boolean(p));
  const relatedCapabilities = CAPABILITY_PILLARS.filter((c) => project.relatedCapabilityIds.includes(c.id));

  const demoId = getDemoIdFromUrl(project.demoUrl);
  const isExternalDemo = Boolean(project.demoUrl && project.demoUrl.startsWith('http'));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    trackPortfolioEvent('case_study_view', {
      event_category: 'case_study_engagement',
      event_label: project.id,
      project_id: project.id,
    });
  }, [project.id]);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <Navbar baseHref="/" backHref="/#projects" backLabel="Back to Selected Work" />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <a href="/#projects" className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--accent-bright)]">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Selected Work</span>
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--accent-bright)]">{project.title}</span>
        </nav>

        <header className="border-b border-[var(--border-subtle)] pb-8">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant="default">{project.maturity}</Badge>
            {project.categories.map((cat) => (
              <Badge key={cat} variant="outline">
                {cat}
              </Badge>
            ))}
          </div>

          <h1 className="font-[var(--font-display)] text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {project.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            {project.shortDesc}
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 sm:grid-cols-2">
            <div>
              <dt className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Domain &amp; Scope
              </dt>
              <dd className="mt-1 text-sm font-medium text-[var(--text-primary)]">{project.domain}</dd>
            </div>
            <div>
              <dt className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Implementation Stage
              </dt>
              <dd className="mt-1 text-sm font-medium text-[var(--text-primary)]">{project.maturity}</dd>
            </div>
          </dl>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            {project.websiteUrl && (
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--accent-border)] bg-[var(--bg-card)] p-5 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent-bright)]">
                    Production Website
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Visit the deployed web application at {project.websiteUrl.replace('https://', '')}.
                  </p>
                </div>
                <Button asChild>
                  <a
                    href={project.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackPortfolioEvent('outbound_click', {
                        event_category: 'outbound_proof',
                        event_label: `${project.id}_website_banner`,
                        project_id: project.id,
                        link_url: project.websiteUrl,
                      })
                    }
                    data-analytics-manual="true"
                  >
                    <span>Visit Website</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
              </div>
            )}

            {project.demoUrl && (
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-bold)] bg-[var(--bg-card)] p-5 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <p className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent-bright)]">
                    Interactive Solution Demo
                  </p>
                  <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--text-primary)]">
                    {project.demoTitle || project.title}
                  </h2>
                  {project.demoDesc && <p className="text-sm text-[var(--text-secondary)]">{project.demoDesc}</p>}
                  {project.demoDisclosure && (
                    <p className="text-xs text-[var(--text-muted)]">{project.demoDisclosure}</p>
                  )}
                </div>
                <Button variant="brassOutline" asChild className="shrink-0">
                  <a
                    href={project.demoUrl}
                    {...(isExternalDemo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    onClick={() =>
                      trackPortfolioEvent('demo_launch', {
                        event_category: 'demo_launch',
                        event_label: `${project.id}_demo_banner`,
                        project_id: project.id,
                        demo_id: demoId,
                        demo_surface: isExternalDemo ? 'external_subrepo_uninstrumented' : 'built_in_demo',
                        link_url: project.demoUrl,
                      })
                    }
                    data-analytics-manual="true"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Explore Demo</span>
                  </a>
                </Button>
              </div>
            )}

            {project.starSummary && (
              <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6">
                <h2 className="mb-4 font-[var(--font-mono)] text-xs font-semibold uppercase tracking-widest text-[var(--accent-bright)]">
                  Business Context &amp; Delivery Summary
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    { label: 'Situation', text: project.starSummary.situation },
                    { label: 'Task', text: project.starSummary.task },
                    { label: 'Action', text: project.starSummary.action },
                    { label: 'Result', text: project.starSummary.result },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4"
                    >
                      <h3 className="font-[var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {item.label}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{item.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {project.sections.map((section) => (
              <section key={section.title} className="space-y-3 border-t border-[var(--border-subtle)] pt-6">
                <h2 className="font-[var(--font-display)] text-2xl font-medium text-[var(--text-primary)]">
                  {section.title}
                </h2>
                <div
                  className="case-study-prose text-sm sm:text-base"
                  dangerouslySetInnerHTML={{ __html: section.contentHtml }}
                />
              </section>
            ))}

            {(project.measuredOutcomes?.length || project.technicalEvaluations?.length) && (
              <section className="space-y-3 border-t border-[var(--border-subtle)] pt-6">
                <h2 className="font-[var(--font-display)] text-2xl font-medium text-[var(--text-primary)]">
                  Measured Outcomes &amp; Technical Evaluations
                </h2>
                {project.measuredOutcomes && project.measuredOutcomes.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent-bright)]">
                      Observed Operational Outcomes
                    </h3>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
                      {project.measuredOutcomes.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {project.technicalEvaluations && project.technicalEvaluations.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <h3 className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent-bright)]">
                      Technical Evaluation Results
                    </h3>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
                      {project.technicalEvaluations.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6">
              <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--text-primary)]">
                Delivered Capabilities
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {project.deliveredCapabilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <div className="my-5 border-t border-[var(--border-subtle)]" />

              <h2 className="font-[var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                Technologies Applied
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.technologies.map((tech) => (
                  <Badge key={tech} variant="outline">
                    {tech}
                  </Badge>
                ))}
              </div>

              {relatedCapabilities.length > 0 && (
                <>
                  <div className="my-5 border-t border-[var(--border-subtle)]" />
                  <h2 className="font-[var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                    Relevant Capabilities
                  </h2>
                  <ul className="mt-2.5 space-y-1.5 text-sm">
                    {relatedCapabilities.map((cap) => (
                      <li key={cap.id}>
                        <a href={`/#${cap.id}`} className="text-[var(--accent-bright)] hover:underline">
                          {cap.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {relatedProjects.length > 0 && (
                <>
                  <div className="my-5 border-t border-[var(--border-subtle)]" />
                  <h2 className="font-[var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                    Related Case Studies
                  </h2>
                  <ul className="mt-2.5 space-y-2 text-sm">
                    {relatedProjects.map((rel) => (
                      <li key={rel.id}>
                        <a href={`/projects/${rel.id}/`} className="text-[var(--text-secondary)] hover:text-[var(--accent-bright)]">
                          {rel.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <Button className="w-full" asChild>
                  <a href="/#contact">Discuss a Similar Requirement</a>
                </Button>
              </div>
            </div>
          </aside>
        </div>

        <nav
          aria-label="Adjacent project case studies"
          className="mt-14 grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-8 sm:grid-cols-2"
        >
          <a
            href={`/projects/${prevProject.id}/`}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors hover:border-[var(--accent)]"
          >
            <span className="inline-flex items-center gap-1.5 font-[var(--font-mono)] text-xs text-[var(--text-muted)]">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous Case Study
            </span>
            <p className="mt-1 font-[var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
              {prevProject.title}
            </p>
          </a>

          <a
            href={`/projects/${nextProject.id}/`}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-left transition-colors hover:border-[var(--accent)] sm:text-right"
          >
            <span className="inline-flex items-center gap-1.5 font-[var(--font-mono)] text-xs text-[var(--text-muted)]">
              Next Case Study <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <p className="mt-1 font-[var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
              {nextProject.title}
            </p>
          </a>
        </nav>
      </main>

      <Footer />
      <ConsentBanner />
    </div>
  );
}
