export function Footer() {
  const openConsent = () => {
    if (typeof window !== 'undefined') {
      if (window.PortfolioConsent) {
        window.PortfolioConsent.openPreferences();
      } else {
        window.dispatchEvent(new CustomEvent('portfolio:open-consent'));
      }
    }
  };

  return (
    <footer className="bg-[var(--bg-primary)] py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1">
          <p className="font-[var(--font-display)] text-base font-medium text-[var(--text-primary)]">
            Ishraq Ahmad
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            AI Implementation &amp; Automation Specialist | Business Process Optimisation, AI Enablement &amp; Systems Integration
          </p>
          <p className="text-xs text-[var(--text-muted)]">&copy; 2026 Ishraq Ahmad. All rights reserved.</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
          <a href="/#projects" className="hover:text-[var(--accent-bright)]">
            Selected Work
          </a>
          <a href="/#skills" className="hover:text-[var(--accent-bright)]">
            Capabilities
          </a>
          <a href="/Ishraq_Ahmad_Resume.pdf" download="Ishraq_Ahmad_Resume.pdf" className="hover:text-[var(--accent-bright)]">
            Download CV
          </a>
          <button
            type="button"
            onClick={openConsent}
            className="cursor-pointer underline underline-offset-4 hover:text-[var(--accent-bright)]"
          >
            Privacy &amp; Analytics
          </button>
        </div>
      </div>
    </footer>
  );
}
