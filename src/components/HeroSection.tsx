import { ArrowDownRight, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HeroGraphic } from '@/components/HeroGraphic';
import { trackPortfolioEvent } from '@/lib/analytics';

export function HeroSection() {
  const handleCta = (label: string) => {
    trackPortfolioEvent('select_content', {
      event_category: 'hero_cta',
      event_label: label,
    });
  };

  const handleCvDownload = () => {
    trackPortfolioEvent('file_download', {
      event_category: 'conversion',
      event_label: 'Ishraq_Ahmad_Resume.pdf',
      file_name: 'Ishraq_Ahmad_Resume.pdf',
      file_extension: 'pdf',
      link_text: 'Download CV',
      link_url: '/Ishraq_Ahmad_Resume.pdf',
    });
  };

  return (
    <section id="hero" className="border-b border-[var(--border-subtle)] py-14 sm:py-20">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <p className="mb-3 font-[var(--font-mono)] text-xs font-medium uppercase tracking-widest text-[var(--accent-bright)]">
            AI Implementation &amp; Automation Specialist
          </p>
          <p className="mb-4 text-xs font-medium tracking-wide text-[var(--text-muted)]">
            Business Process Optimisation | AI Enablement | Systems Integration
          </p>

          <h1 className="font-[var(--font-display)] text-4xl font-medium leading-[1.12] tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Improving how businesses operate through AI and automation.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            I work directly with founders and business teams as an AI and automation engineer. I handle both the
            planning and the technical build end to end, from understanding team workflows to getting systems running
            smoothly.
          </p>

          <div className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--status-success-text)]" aria-hidden="true" />
              AI &amp; ML Engineer at Codersarts
            </span>
            <span className="text-[var(--border-bold)]" aria-hidden="true">|</span>
            <span>Open to full-time roles &amp; consulting</span>
          </div>

          <p className="mt-4 font-[var(--font-display)] text-lg italic text-[var(--accent-bright)]">
            Problem solver first. Engineer second.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <a href="#projects" onClick={() => handleCta('explore_my_work')} data-analytics-manual="true">
                <span>Explore My Work</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <a href="#contact" onClick={() => handleCta('discuss_an_opportunity')} data-analytics-manual="true">
                <span>Discuss an Opportunity</span>
              </a>
            </Button>
            <Button variant="ghost" size="lg" asChild>
              <a
                href="/Ishraq_Ahmad_Resume.pdf"
                download="Ishraq_Ahmad_Resume.pdf"
                onClick={handleCvDownload}
                data-analytics-manual="true"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download CV</span>
              </a>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <HeroGraphic />
        </div>
      </div>
    </section>
  );
}
