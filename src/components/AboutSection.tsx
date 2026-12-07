import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackPortfolioEvent } from '@/lib/analytics';

export function AboutSection() {
  const handleResumeDownload = () => {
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
    <section id="about" className="border-b border-[var(--border-subtle)] py-14 sm:py-16">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <div className="overflow-hidden rounded-xl border border-[var(--border-bold)] bg-[var(--bg-card)] p-4">
            <img
              src="/Ishraq_Photo.jpg"
              alt="Portrait of Ishraq Ahmad, AI Implementation and Automation Specialist"
              width={480}
              height={560}
              className="aspect-[6/7] w-full rounded-md object-cover object-top"
            />
            <dl className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Current Role</dt>
                <dd className="text-right font-medium text-[var(--text-primary)]">
                  AI &amp; ML Engineer, Codersarts (Aug 2024 - Present)
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Education</dt>
                <dd className="text-right font-medium text-[var(--text-primary)]">B.Tech CSE, Jamia Hamdard (2020-2024)</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Languages</dt>
                <dd className="text-right font-medium text-[var(--text-primary)]">English, Hindi, Urdu</dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                <dt className="text-[var(--text-muted)]">Profiles</dt>
                <dd className="flex items-center gap-3 text-right font-medium">
                  <a
                    href="https://www.linkedin.com/in/ishraqahmad/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-bright)] underline decoration-[var(--accent-border)] underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    LinkedIn
                  </a>
                  <a
                    href="https://github.com/KarlMagus"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-bright)] underline decoration-[var(--accent-border)] underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    GitHub
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-8">
          <p className="mb-2 font-[var(--font-mono)] text-xs font-medium uppercase tracking-widest text-[var(--accent-bright)]">
            About
          </p>
          <h2 className="font-[var(--font-display)] text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
            How I work with teams.
          </h2>

          <div className="mt-5 space-y-4 text-base leading-relaxed text-[var(--text-secondary)]">
            <p>
              Based in New Delhi, I have worked directly with founders, department leads, and operations teams globally (including clients across the US, UAE, Europe, and Canada).
              I bridge business analysis and technical delivery across both full-time roles and consulting work, and I am open to remote international roles as well as relocating for the right opportunity.
            </p>
            <p>
              Across all the projects above, I worked directly on client-focused builds across different industries using
              AI-assisted development. Instead of pushing one stack, I choose the tools that fit the team and the budget,
              run practical workshops and training sessions, and work closely with both business leads and engineers.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="default" asChild>
              <a
                href="/Ishraq_Ahmad_Resume.pdf"
                download="Ishraq_Ahmad_Resume.pdf"
                onClick={handleResumeDownload}
                data-analytics-manual="true"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download CV</span>
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href="#contact">Discuss an Opportunity</a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
