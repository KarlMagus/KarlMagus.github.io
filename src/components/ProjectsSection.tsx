import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Play, Search, X } from 'lucide-react';
import {
  getDemoIdFromUrl,
  PORTFOLIO_PROJECTS,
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
  const [searchQuery, setSearchQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSearching = searchQuery.trim().length > 0;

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
    if (!isSearching) return PORTFOLIO_PROJECTS;
    return PORTFOLIO_PROJECTS.filter((project) => matchesProjectQuery(project, searchQuery));
  }, [isSearching, searchQuery]);

  const featuredProjects = useMemo(() => PORTFOLIO_PROJECTS.slice(0, 6), []);
  const additionalProjects = useMemo(() => PORTFOLIO_PROJECTS.slice(6), []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      const q = value.trim().toLowerCase();
      const count = PORTFOLIO_PROJECTS.filter((project) => matchesProjectQuery(project, q)).length;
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
            Selected Work
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            A selection of solutions I&apos;ve designed and built across industries, from enterprise AI systems and
            business process automation to end-to-end software products. Explore the work by business problem, industry
            or technology.
          </p>
        </div>

        {/* Search across all 16 projects */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search by problem, industry or technology..."
              aria-label="Search by problem, industry or technology"
              className="pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-sm p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="text-xs text-[var(--text-muted)]" role="status" aria-live="polite">
            {isSearching
              ? filteredProjects.length === 1
                ? '1 matching project'
                : `${filteredProjects.length} matching projects`
              : ''}
          </p>
        </div>

        {isSearching ? (
          filteredProjects.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project, index) => (
                <ProjectCardItem
                  key={project.id}
                  project={project}
                  gridPosition={index + 1}
                  listContext="search"
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">No projects match your search.</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => handleSearchChange('')}>
                Clear search
              </Button>
            </div>
          )
        ) : (
          <>
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featuredProjects.map((project, index) => (
                <ProjectCardItem
                  key={project.id}
                  project={project}
                  gridPosition={index + 1}
                  listContext="default"
                />
              ))}
            </div>

            <details
              className="group mt-8"
              open={isExpanded}
              onToggle={(e) => setIsExpanded(e.currentTarget.open)}
            >
              <summary className="flex cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden">
                <span className="inline-flex items-center gap-2 rounded-md border border-[var(--border-bold)] bg-[var(--bg-card)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-bright)]">
                  <span className="group-open:hidden">Explore all 16 projects</span>
                  <span className="hidden group-open:inline">Show less</span>
                  <ChevronDown
                    className="h-4 w-4 text-[var(--accent-bright)] transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </span>
              </summary>

              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {additionalProjects.map((project, index) => (
                  <ProjectCardItem
                    key={project.id}
                    project={project}
                    gridPosition={featuredProjects.length + index + 1}
                    listContext="default"
                  />
                ))}
              </div>
            </details>
          </>
        )}
      </div>
    </section>
  );
}
