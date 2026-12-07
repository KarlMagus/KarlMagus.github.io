import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Play, Search, X } from 'lucide-react';
import {
  getCategoryCounts,
  getDemoIdFromUrl,
  PORTFOLIO_PROJECTS,
  type ProjectCategory,
  type ProjectRecord,
} from '@/data/projects';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  trackPortfolioEvent,
  trackProjectImpression,
  trackProjectSearchSummary,
  trackProjectSelection,
} from '@/lib/analytics';

type ActiveFilter = 'All' | ProjectCategory;

interface ProjectCardItemProps {
  project: ProjectRecord;
  gridPosition: number;
  listContext: 'default' | 'filtered' | 'search';
}

function ProjectCardItem({ project, gridPosition, listContext }: ProjectCardItemProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!timer) {
            timer = setTimeout(() => {
              trackProjectImpression(project.id, gridPosition, listContext);
            }, 1000);
          }
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: [0.5] }
    );

    observer.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [project.id, gridPosition, listContext]);

  const caseStudyUrl = `/projects/${project.id}/`;
  const demoId = getDemoIdFromUrl(project.demoUrl);
  const isExternalDemo = Boolean(project.demoUrl && project.demoUrl.startsWith('http'));

  const handleCaseStudyClick = () => {
    trackProjectSelection(project.id, gridPosition, listContext, 'case_study');
  };

  const handleWebsiteClick = () => {
    trackProjectSelection(project.id, gridPosition, listContext, 'website');
    if (project.websiteUrl) {
      trackPortfolioEvent('outbound_click', {
        event_category: 'outbound_proof',
        event_label: `${project.id}_website`,
        project_id: project.id,
        link_url: project.websiteUrl,
      });
    }
  };

  const handleDemoClick = () => {
    trackProjectSelection(project.id, gridPosition, listContext, 'demo');
    if (project.demoUrl) {
      trackPortfolioEvent('demo_launch', {
        event_category: 'demo_launch',
        event_label: `${project.id}_demo_card`,
        project_id: project.id,
        demo_id: demoId,
        demo_surface: isExternalDemo ? 'external_subrepo_uninstrumented' : 'built_in_demo',
        link_url: project.demoUrl,
      });
    }
  };

  return (
    <Card
      ref={cardRef}
      data-project-id={project.id}
      data-grid-position={gridPosition}
      className="flex h-full flex-col"
    >
      <CardHeader>
        <CardTitle>
          <a
            href={caseStudyUrl}
            onClick={handleCaseStudyClick}
            data-analytics-manual="true"
            className="hover:text-[var(--accent-bright)]"
          >
            {project.title}
          </a>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{project.summary}</p>
          {project.cardHighlight && (
            <p className="border-l-2 border-[var(--accent)] pl-3 text-xs font-medium text-[var(--text-muted)]">
              {project.cardHighlight}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
          {project.websiteUrl && (
            <Button variant="brassOutline" size="sm" asChild>
              <a
                href={project.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWebsiteClick}
                data-analytics-manual="true"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-success-text)]" aria-hidden="true" />
                <span>Live Website</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          )}

          {project.demoUrl && (
            <Button variant="brassOutline" size="sm" asChild>
              <a
                href={project.demoUrl}
                {...(isExternalDemo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                onClick={handleDemoClick}
                data-analytics-manual="true"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Explore Demo</span>
              </a>
            </Button>
          )}

          <Button variant="outline" size="sm" asChild className="ml-auto">
            <a href={caseStudyUrl} onClick={handleCaseStudyClick} data-analytics-manual="true">
              <span>View Case Study</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function ProjectsSection() {
  const [activeCategory, setActiveCategory] = useState<ActiveFilter>('All');
  const [interactiveOnly, setInteractiveOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const categoryCounts = useMemo(() => getCategoryCounts(), []);
  const interactiveProofCount = useMemo(
    () => PORTFOLIO_PROJECTS.filter((p) => Boolean(p.demoUrl || p.websiteUrl)).length,
    []
  );

  const matchesProjectQuery = (project: ProjectRecord, rawQuery: string) => {
    const tokens = rawQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return true;
    const haystack = [
      project.title,
      project.summary,
      project.shortDesc,
      project.domain,
      project.maturity,
      project.cardHighlight || '',
      ...project.technologies,
      ...(project.searchTerms || []),
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  };

  const filteredProjects = useMemo(() => {
    return PORTFOLIO_PROJECTS.filter((project) => {
      const matchesCategory =
        activeCategory === 'All' || project.categories.includes(activeCategory);
      if (!matchesCategory) return false;
      if (interactiveOnly && !project.demoUrl && !project.websiteUrl) return false;
      return matchesProjectQuery(project, searchQuery);
    });
  }, [activeCategory, interactiveOnly, searchQuery]);

  const listContext: 'default' | 'filtered' | 'search' = searchQuery.trim()
    ? 'search'
    : activeCategory !== 'All' || interactiveOnly
      ? 'filtered'
      : 'default';

  const handleSelectCategory = (cat: ActiveFilter) => {
    setActiveCategory(cat);
    trackPortfolioEvent('project_filter', {
      event_category: 'project_discovery',
      event_label: cat,
      filter_group: cat,
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      const q = value.trim().toLowerCase();
      const count = PORTFOLIO_PROJECTS.filter((project) => {
        const matchesCat = activeCategory === 'All' || project.categories.includes(activeCategory);
        if (!matchesCat) return false;
        return matchesProjectQuery(project, q);
      }).length;
      trackProjectSearchSummary(count, Boolean(q));
    }, 600);
  };

  return (
    <section id="projects" className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="mb-2 font-[var(--font-mono)] text-xs font-medium uppercase tracking-widest text-[var(--accent-bright)]">
            Client-Oriented Implementations
          </p>
          <h2 className="font-[var(--font-display)] text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Selected Work &amp; Case Studies
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            All the projects below are client requirement based that I built independently using AI-assisted
            development. They cover different industries, tools, and project stages, and you can filter by category,
            search by the problem, or jump straight to live apps and demos.
          </p>
        </div>

        {/* Discovery Controls */}
        <div className="mt-8 flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by use case, industry, or technology..."
                aria-label="Search projects by use case, industry, or technology"
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <p className="text-xs text-[var(--text-muted)]" role="status" aria-live="polite">
              Showing {filteredProjects.length} of {PORTFOLIO_PROJECTS.length} projects
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Optional category convenience filters"
          >
            <button
              type="button"
              onClick={() => handleSelectCategory('All')}
              aria-pressed={activeCategory === 'All'}
              data-analytics-manual="true"
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${activeCategory === 'All'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--raw-ink-950)]'
                : 'border-[var(--border-bold)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                }`}
            >
              All ({PORTFOLIO_PROJECTS.length})
            </button>

            {categoryCounts.map(({ category, count }) => (
              <button
                key={category}
                type="button"
                onClick={() => handleSelectCategory(category)}
                aria-pressed={activeCategory === category}
                data-analytics-manual="true"
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${activeCategory === category
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--raw-ink-950)]'
                  : 'border-[var(--border-bold)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {category} ({count})
              </button>
            ))}

            <button
              type="button"
              onClick={() => setInteractiveOnly((prev) => !prev)}
              aria-pressed={interactiveOnly}
              data-analytics-manual="true"
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${interactiveOnly
                ? 'border-[var(--status-success-text)] bg-[var(--status-success-text)] text-[var(--raw-ink-950)]'
                : 'border-[var(--accent-border)] bg-[var(--bg-primary)] text-[var(--accent-bright)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                }`}
            >
              Live &amp; Interactive ({interactiveProofCount})
            </button>
          </div>
        </div>

        {/* Equal-Footing Project Grid */}
        {filteredProjects.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project, index) => (
              <ProjectCardItem
                key={project.id}
                project={project}
                gridPosition={index + 1}
                listContext={listContext}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No projects match your current filter or search terms.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setActiveCategory('All');
                setInteractiveOnly(false);
                setSearchQuery('');
              }}
            >
              Reset Discovery Filters
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
