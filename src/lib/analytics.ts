declare global {
  interface Window {
    trackEvent?: (name: string, params?: Record<string, unknown>) => boolean;
    PortfolioAnalytics?: {
      measurementId: string;
      telemetryMode: 'production' | 'local_disabled';
      trackEvent: (name: string, params?: Record<string, unknown>) => boolean;
      recordImpression: (projectId: string, gridPosition: number, listContext: string) => void;
      recordProjectSelect: (projectId: string, gridPosition: number, listContext: string, targetType: string) => void;
      recordSearch: (resultCount: number, hasQuery: boolean) => void;
      getAttribution: () => Record<string, unknown>;
      getSessionLog: () => Array<{ name: string; params: Record<string, unknown> }>;
    };
    PortfolioConsent?: {
      getStatus: () => 'unset' | 'accepted' | 'rejected';
      accept: () => void;
      reject: () => void;
      withdraw: () => void;
      openPreferences: () => void;
      subscribe: (cb: (status: 'unset' | 'accepted' | 'rejected') => void) => () => void;
    };
  }
}

export function trackPortfolioEvent(name: string, params: Record<string, unknown> = {}) {
  if (typeof window !== 'undefined' && typeof window.trackEvent === 'function') {
    return window.trackEvent(name, params);
  }
  return false;
}

export function trackProjectImpression(projectId: string, gridPosition: number, listContext: string) {
  if (typeof window !== 'undefined' && window.PortfolioAnalytics) {
    window.PortfolioAnalytics.recordImpression(projectId, gridPosition, listContext);
  }
}

export function trackProjectSelection(
  projectId: string,
  gridPosition: number,
  listContext: string,
  targetType: 'case_study' | 'website' | 'demo'
) {
  if (typeof window !== 'undefined' && window.PortfolioAnalytics) {
    window.PortfolioAnalytics.recordProjectSelect(projectId, gridPosition, listContext, targetType);
  }
}

export function trackProjectSearchSummary(resultCount: number, hasQuery: boolean) {
  if (typeof window !== 'undefined' && window.PortfolioAnalytics) {
    window.PortfolioAnalytics.recordSearch(resultCount, hasQuery);
  }
}
