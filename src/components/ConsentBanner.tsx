import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ConsentBanner() {
  const [status, setStatus] = useState<'unset' | 'accepted' | 'rejected'>('unset');
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.PortfolioConsent) return;
    const current = window.PortfolioConsent.getStatus();
    setStatus(current);
    if (current === 'unset') {
      setPanelOpen(true);
    }
    const unsubscribe = window.PortfolioConsent.subscribe((next) => {
      setStatus(next);
      if (next === 'unset') {
        setPanelOpen(true);
      }
    });

    const handleOpen = () => setPanelOpen(true);
    window.addEventListener('portfolio:open-consent', handleOpen);
    return () => {
      unsubscribe();
      window.removeEventListener('portfolio:open-consent', handleOpen);
    };
  }, []);

  if (!panelOpen) return null;

  const handleAccept = () => {
    window.PortfolioConsent?.accept();
    setStatus('accepted');
    setPanelOpen(false);
  };

  const handleReject = () => {
    window.PortfolioConsent?.reject();
    setStatus('rejected');
    setPanelOpen(false);
  };

  const handleWithdraw = () => {
    window.PortfolioConsent?.withdraw();
    setStatus('rejected');
    setPanelOpen(false);
  };

  return (
    <aside
      aria-label="Privacy and analytics preferences"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-md rounded-xl border border-[var(--border-bold)] bg-[var(--bg-secondary)] p-4 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-bright)]" aria-hidden="true" />
        <div className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          <p className="font-semibold text-[var(--text-primary)]">
            Privacy &amp; Analytics Preferences
          </p>
          <p>
            Analytics cookies stay off by default. Accept to allow aggregate, IP-anonymised portfolio usage analytics
            (never form details or personal data), or reject to browse strictly without analytics cookies. Current
            setting: <strong className="text-[var(--text-primary)]">{status === 'accepted' ? 'Accepted' : status === 'rejected' ? 'Rejected' : 'Default (Denied)'}</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button size="sm" onClick={handleAccept}>
              Accept Analytics
            </Button>
            {status === 'accepted' ? (
              <Button size="sm" variant="outline" onClick={handleWithdraw}>
                Withdraw Consent
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={handleReject}>
                Reject
              </Button>
            )}
            {status !== 'unset' && (
              <Button size="sm" variant="ghost" onClick={() => setPanelOpen(false)}>
                Close
              </Button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
