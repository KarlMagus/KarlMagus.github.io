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
      className="fixed bottom-3 left-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-3xl -translate-x-1/2 rounded-lg border border-[var(--border-bold)] bg-[var(--bg-secondary)]/95 px-4 py-2.5 shadow-xl backdrop-blur-md"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-start gap-2.5 text-xs leading-snug text-[var(--text-secondary)] sm:items-center">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-bright)] sm:mt-0" aria-hidden="true" />
          <p>
            <span className="font-semibold text-[var(--text-primary)]">Analytics stay off by default.</span>{' '}
            Allow anonymous usage stats?{' '}
            <span className="text-[var(--text-muted)]">
              ({status === 'accepted' ? 'Accepted' : status === 'rejected' ? 'Rejected' : 'Off'})
            </span>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button size="sm" className="h-8 px-3 text-xs" onClick={handleAccept}>
            Accept Analytics
          </Button>
          {status === 'accepted' ? (
            <Button size="sm" variant="outline" className="h-8 px-3 text-xs" onClick={handleWithdraw}>
              Withdraw Consent
            </Button>
          ) : (
            <Button size="sm" variant="outline" className="h-8 px-3 text-xs" onClick={handleReject}>
              Reject
            </Button>
          )}
          {status !== 'unset' && (
            <Button size="sm" variant="ghost" className="h-8 px-2.5 text-xs" onClick={() => setPanelOpen(false)}>
              Close
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}
