import { useState } from 'react';
import { Download, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { trackPortfolioEvent } from '@/lib/analytics';

interface NavbarProps {
  isHomePage?: boolean;
  backHref?: string;
  backLabel?: string;
}

const NAV_LINKS = [
  { label: 'Home', anchor: '#hero' },
  { label: 'Work', anchor: '#projects' },
  { label: 'About', anchor: '#about' },
  { label: 'Capabilities', anchor: '#skills' },
  { label: 'Contact', anchor: '#contact' },
];

export function Navbar({ isHomePage = false, backHref, backLabel }: NavbarProps) {
  const [open, setOpen] = useState(false);

  const resolveAnchor = (anchor: string) => {
    if (isHomePage) return anchor;
    return anchor === '#hero' ? '/' : `/${anchor}`;
  };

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
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a
          href="/"
          className="inline-flex items-center gap-2.5 text-base font-medium tracking-tight text-[var(--text-primary)]"
          aria-label="Ishraq Ahmad Home"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="1" y="1" width="30" height="30" rx="6" fill="#1c1916" stroke="#c4a574" strokeWidth="1.5" />
            <path d="M10.5 22V10M15.5 22L19.5 10L23.5 22M16.8 18.2H22.2" stroke="#c4a574" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-[var(--font-display)] text-lg font-medium">Ishraq Ahmad</span>
        </a>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <a
              key={item.anchor}
              href={resolveAnchor(item.anchor)}
              className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-bright)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {backHref && backLabel && (
            <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
              <a href={backHref}>{backLabel}</a>
            </Button>
          )}
          <Button variant="brassOutline" size="sm" asChild>
            <a
              href="/Ishraq_Ahmad_Resume.pdf"
              download="Ishraq_Ahmad_Resume.pdf"
              onClick={handleResumeDownload}
              data-analytics-manual="true"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download CV</span>
            </a>
          </Button>

          <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Open navigation menu">
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent aria-label="Mobile navigation drawer">
                <div className="mt-8 flex flex-col gap-3">
                  {NAV_LINKS.map((item) => (
                    <SheetClose asChild key={item.anchor}>
                      <a
                        href={resolveAnchor(item.anchor)}
                        className="rounded-md px-3 py-2 text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--accent-bright)]"
                      >
                        {item.label}
                      </a>
                    </SheetClose>
                  ))}
                  {backHref && backLabel && (
                    <SheetClose asChild>
                      <a
                        href={backHref}
                        className="mt-2 rounded-md border border-[var(--border-bold)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)]"
                      >
                        {backLabel}
                      </a>
                    </SheetClose>
                  )}
                  <a
                    href="/Ishraq_Ahmad_Resume.pdf"
                    download="Ishraq_Ahmad_Resume.pdf"
                    onClick={handleResumeDownload}
                    data-analytics-manual="true"
                    className="mt-3 inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--raw-ink-950)]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Download CV</span>
                  </a>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
