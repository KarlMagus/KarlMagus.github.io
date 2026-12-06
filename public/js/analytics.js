/* Consent-aware, privacy-preserving GA4 telemetry and acquisition attribution module (G-NEJV1LG1SL). */
(() => {
  const MEASUREMENT_ID = 'G-NEJV1LG1SL';
  const CONSENT_STORAGE_KEY = 'portfolio_analytics_consent';
  const ATTRIBUTION_STORAGE_KEY = 'portfolio_utm_attribution';
  const IMPRESSION_DEDUP_KEY = 'portfolio_impressions_v1';
  const SELECTION_DEDUP_KEY = 'portfolio_selections_v1';
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const MAX_EVENT_PARAMS = 25;
  const LONG_URL_KEYS = new Set(['link_url', 'page_location', 'page_referrer']);

  const SENSITIVE_KEY_PATTERN =
    /^(name|full_name|first_name|last_name|contact_name|email|e_mail|contact_email|phone|tel|telephone|mobile|message|brief|contact_brief|body|text|address|street|ssn|password|secret|token|search_term|query)$/i;
  const SENSITIVE_QUERY_PARAM_PATTERN =
    /([?&])(email|e_mail|name|full_name|first_name|last_name|contact_name|phone|tel|telephone|mobile|brief|message|body|q|query)=([^&#]*)/gi;
  const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const PHONE_PATTERN =
    /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b|\+\d{1,3}[\s.-]?\d{4,5}[\s.-]?\d{4,6}\b/g;
  const GA4_NAME_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;

  const KNOWN_AI_REFERRERS = new Map([
    ['chatgpt.com', 'chatgpt.com'],
    ['chat.openai.com', 'chatgpt.com'],
    ['perplexity.ai', 'perplexity.ai'],
    ['www.perplexity.ai', 'perplexity.ai'],
    ['claude.ai', 'claude.ai'],
    ['gemini.google.com', 'gemini.google.com'],
    ['copilot.microsoft.com', 'copilot.microsoft.com'],
  ]);

  const INTERNAL_DEMO_ROUTES = new Map([
    ['/demos/sql-generation/', 'demo_sql_finetuning'],
    ['/demos/spark-etl-compiler/', 'demo_etl_generator'],
    ['/demos/classroom-analytics/', 'demo_classroom_cv'],
    ['/demos/m365-power-platform/', 'demo_power_platform'],
    ['/demos/support-copilot/', 'demo_multilingual_support'],
    ['/demos/property-statutory-gate/', 'demo_nordic_property'],
    ['/demos/dealflow-crm-sync/', 'demo_dealbridge_crm'],
    ['/demos/clinical-intake-clearance/', 'demo_clinical_intake'],
  ]);

  const urlParams = new URLSearchParams(window.location.search || '');
  const hostname = (window.location.hostname || '').toLowerCase();
  const isLocalOrTestEnv =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    window.location.protocol === 'file:' ||
    navigator.webdriver === true ||
    urlParams.get('analytics_disabled') === '1';

  const telemetryMode = isLocalOrTestEnv ? 'local_disabled' : 'production';
  const sessionEventLog = [];
  const pendingQueue = [];
  const consentSubscribers = new Set();
  let isBootstrapped = false;
  let initialPageViewTracked = false;
  let consentedPageViewSent = false;

  function readConsentStatus() {
    try {
      const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (val === 'accepted' || val === 'rejected') return val;
    } catch (_) {
      /* ignore storage errors */
    }
    return 'unset';
  }

  let consentStatus = readConsentStatus();

  function clearGaCookies() {
    if (typeof document === 'undefined') return;
    const cookies = (document.cookie || '').split(';');
    cookies.forEach((entry) => {
      const name = entry.split('=')[0].trim();
      if (/^(_ga|_gid|_gat)/i.test(name)) {
        document.cookie = `${name}=; Max-Age=0; path=/;`;
        if (hostname) {
          document.cookie = `${name}=; Max-Age=0; path=/; domain=.${hostname};`;
        }
      }
    });
  }

  function applyConsentToGtag(status) {
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: status === 'accepted' ? 'granted' : 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    }
  }

  function injectGtagScriptIfPermitted() {
    if (isLocalOrTestEnv || consentStatus !== 'accepted') return;
    if (typeof document === 'undefined' || !document.head) return;
    const existing = document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}"]`);
    if (existing) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    script.addEventListener('load', flushQueue);
    document.head.appendChild(script);
  }

  function setConsentStatus(nextStatus) {
    pendingQueue.length = 0;
    consentStatus = nextStatus;
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, nextStatus);
    } catch (_) {
      /* ignore */
    }
    if (nextStatus === 'rejected') {
      clearGaCookies();
    }
    applyConsentToGtag(nextStatus);
    if (nextStatus === 'accepted') {
      injectGtagScriptIfPermitted();
      if (!consentedPageViewSent) {
        consentedPageViewSent = true;
        trackEvent('page_view', {
          page_path: window.location.pathname || '/',
          page_title: document.title || '',
        });
      }
      flushQueue();
    }
    consentSubscribers.forEach((cb) => {
      try {
        cb(nextStatus);
      } catch (_) {
        /* ignore subscriber error */
      }
    });
  }

  function normalizeIdentifier(rawValue) {
    return String(rawValue || '')
      .trim()
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
  }

  function normalizeEventName(name) {
    const clean = normalizeIdentifier(name);
    return GA4_NAME_PATTERN.test(clean) ? clean : null;
  }

  function redactPII(value, keyHint = '') {
    if (keyHint && SENSITIVE_KEY_PATTERN.test(String(keyHint).trim())) {
      return '[REDACTED_PII]';
    }
    if (value === null || value === undefined) return undefined;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;

    let str = String(value).trim();
    if (!str) return '';

    if (/^mailto:/i.test(str)) {
      return 'mailto:[REDACTED_EMAIL]';
    }
    if (str.includes('?')) {
      str = str.replace(SENSITIVE_QUERY_PARAM_PATTERN, '$1$2=[REDACTED_PII]');
    }
    str = str.replace(EMAIL_PATTERN, '[REDACTED_EMAIL]');
    str = str.replace(PHONE_PATTERN, '[REDACTED_PHONE]');
    return str;
  }

  function parseReferrerHost() {
    const rawRef = (document.referrer || '').trim();
    if (!rawRef) return '';
    try {
      const parsed = new URL(rawRef);
      return (parsed.hostname || '').toLowerCase();
    } catch (_) {
      return '';
    }
  }

  function detectObservedAiReferrer(refHost) {
    if (!refHost) return 'none';
    for (const [domain, canonical] of KNOWN_AI_REFERRERS.entries()) {
      if (refHost === domain || refHost.endsWith(`.${domain}`)) {
        return canonical;
      }
    }
    return 'none';
  }

  function detectUtmAiSource(utmSource) {
    const clean = (utmSource || '').toLowerCase();
    if (!clean) return 'none';
    if (clean.includes('chatgpt')) return 'chatgpt.com';
    if (clean.includes('perplexity')) return 'perplexity.ai';
    if (clean.includes('claude')) return 'claude.ai';
    if (clean.includes('gemini')) return 'gemini.google.com';
    if (clean.includes('copilot')) return 'copilot.microsoft.com';
    return clean.slice(0, 60);
  }

  function classifyAcquisition(refHost, observedAi, utmSource, utmMedium) {
    if (observedAi !== 'none') return 'ai_observed_referrer';
    if (
      utmSource &&
      /(chatgpt|perplexity|claude|gemini|copilot)/i.test(utmSource)
    ) {
      return 'ai_utm_declared';
    }
    if (utmSource || utmMedium) {
      if (/linkedin/i.test(utmSource)) return 'professional_social';
      return 'outreach_campaign';
    }
    if (refHost && refHost !== hostname) {
      if (/google\.|bing\.|duckduckgo\.|ecosia\.|search\.yahoo\./i.test(refHost)) return 'organic_search';
      if (/linkedin\.|lnkd\.in/i.test(refHost)) return 'professional_social';
      if (/github\./i.test(refHost)) return 'code_repository';
      return 'other_referral';
    }
    return 'direct_or_unknown';
  }

  function captureAttribution() {
    const existing = {};
    try {
      const saved = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
      if (saved) Object.assign(existing, JSON.parse(saved));
    } catch (_) {
      /* ignore */
    }

    const refHost = parseReferrerHost();
    const currentUtmSource = urlParams.get('utm_source') ? redactPII(urlParams.get('utm_source'), 'utm_source') : '';
    const currentUtmMedium = urlParams.get('utm_medium') ? redactPII(urlParams.get('utm_medium'), 'utm_medium') : '';

    if (!existing.acquisition_class) {
      const observedAi = detectObservedAiReferrer(refHost);
      existing.observed_ai_referrer = observedAi;
      existing.utm_declared_source = currentUtmSource ? detectUtmAiSource(currentUtmSource) : 'none';
      existing.referrer_host = refHost || 'none';
      existing.acquisition_class = classifyAcquisition(refHost, observedAi, currentUtmSource, currentUtmMedium);
    }

    let updated = !existing.__saved;
    UTM_KEYS.forEach((key) => {
      const val = urlParams.get(key);
      if (val && val.trim()) {
        const cleanVal = redactPII(val, key);
        if (cleanVal && existing[key] !== cleanVal) {
          existing[key] = String(cleanVal).slice(0, 100);
          updated = true;
        }
      }
    });

    if (updated) {
      existing.__saved = true;
      try {
        window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(existing));
      } catch (_) {
        /* ignore */
      }
    }

    const out = { ...existing };
    delete out.__saved;
    return out;
  }

  const sessionAttribution = captureAttribution();

  function resolveProjectId(explicitId) {
    if (explicitId) return String(explicitId).trim().slice(0, 100);
    if (document.body?.dataset?.projectId) return String(document.body.dataset.projectId).trim().slice(0, 100);
    const match = (window.location.pathname || '').match(/\/projects\/([^/]+)\/?/i);
    return match && match[1] ? decodeURIComponent(match[1]).slice(0, 100) : '';
  }

  function sanitizeParams(rawParams = {}) {
    const source = rawParams && typeof rawParams === 'object' && !Array.isArray(rawParams) ? rawParams : {};
    const sanitized = {};
    let keyCount = 0;

    const assignParam = (rawKey, rawVal) => {
      if (keyCount >= MAX_EVENT_PARAMS) return;
      const cleanKey = normalizeIdentifier(rawKey);
      if (!GA4_NAME_PATTERN.test(cleanKey)) return;
      if (/^(ga_|google_|firebase_)/.test(cleanKey)) return;
      const cleanVal = redactPII(rawVal, cleanKey);
      if (cleanVal === undefined || cleanVal === '') return;

      if (typeof cleanVal === 'string') {
        const maxLen = LONG_URL_KEYS.has(cleanKey) ? 500 : 100;
        sanitized[cleanKey] = cleanVal.slice(0, maxLen);
      } else {
        sanitized[cleanKey] = cleanVal;
      }
      keyCount = Object.keys(sanitized).length;
    };

    Object.entries(source).forEach(([k, v]) => assignParam(k, v));

    if (!sanitized.project_id) {
      const pid = resolveProjectId(source.project_id);
      if (pid) assignParam('project_id', pid);
    }

    ['acquisition_class', 'observed_ai_referrer', 'utm_declared_source', ...UTM_KEYS].forEach((k) => {
      if (!sanitized[k] && sessionAttribution[k]) {
        assignParam(k, sessionAttribution[k]);
      }
    });

    assignParam('consent_status', consentStatus);
    assignParam('telemetry_mode', telemetryMode);
    return sanitized;
  }

  function flushQueue() {
    if (!isBootstrapped) return;
    while (pendingQueue.length > 0) {
      const item = pendingQueue.shift();
      if (!item || !item.name) continue;
      sessionEventLog.push(item);
      if (!isLocalOrTestEnv && consentStatus === 'accepted' && typeof window.gtag === 'function') {
        window.gtag('event', item.name, item.params);
      }
    }
  }

  function trackEvent(name, params = {}) {
    const cleanName = normalizeEventName(name);
    if (!cleanName) return false;
    const cleanParams = sanitizeParams(params);
    pendingQueue.push({ name: cleanName, params: cleanParams });
    flushQueue();
    return true;
  }

  function readSessionSet(key) {
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw) return new Set(JSON.parse(raw));
    } catch (_) {
      /* ignore */
    }
    return new Set();
  }

  function writeSessionSet(key, set) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify([...set]));
    } catch (_) {
      /* ignore */
    }
  }

  function recordImpression(projectId, gridPosition, listContext) {
    const token = `${projectId}::${listContext}::${gridPosition}`;
    const seen = readSessionSet(IMPRESSION_DEDUP_KEY);
    if (seen.has(token)) return;
    seen.add(token);
    writeSessionSet(IMPRESSION_DEDUP_KEY, seen);
    trackEvent('project_impression', {
      event_category: 'project_discovery',
      event_label: projectId,
      project_id: projectId,
      grid_position: gridPosition,
      list_context: listContext,
    });
  }

  function recordProjectSelect(projectId, gridPosition, listContext, targetType) {
    const token = `${projectId}::${listContext}::${gridPosition}`;
    const seen = readSessionSet(SELECTION_DEDUP_KEY);
    if (seen.has(token)) return;
    seen.add(token);
    writeSessionSet(SELECTION_DEDUP_KEY, seen);
    trackEvent('project_select', {
      event_category: 'project_discovery',
      event_label: `${projectId}_${targetType}`,
      project_id: projectId,
      grid_position: gridPosition,
      list_context: listContext,
      target_type: targetType,
    });
  }

  function recordSearch(resultCount, hasQuery) {
    trackEvent('project_search', {
      event_category: 'project_discovery',
      event_label: hasQuery ? 'search_active' : 'search_cleared',
      has_query: hasQuery,
      result_count: resultCount,
    });
  }

  function handleDelegatedClick(event) {
    const target = event?.target;
    if (!target || typeof target.closest !== 'function') return;

    const declared = target.closest('[data-analytics-event]');
    if (declared) {
      if (declared.getAttribute('data-analytics-manual') === 'true') return;
      const eventName = normalizeEventName(declared.getAttribute('data-analytics-event'));
      if (!eventName) return;
      const params = {};
      const map = {
        'data-analytics-category': 'event_category',
        'data-analytics-label': 'event_label',
        'data-analytics-project': 'project_id',
        'data-analytics-demo': 'demo_id',
        'data-analytics-action': 'demo_action',
      };
      Object.entries(map).forEach(([attr, key]) => {
        const val = declared.getAttribute(attr);
        if (val) params[key] = val;
      });
      trackEvent(eventName, params);
      return;
    }

    const anchor = target.closest('a[href]');
    if (!anchor) return;
    const rawHref = anchor.getAttribute('href') || '';

    try {
      const parsed = new URL(anchor.href, window.location.origin);
      for (const [subpath, demoId] of INTERNAL_DEMO_ROUTES.entries()) {
        if (parsed.pathname.startsWith(subpath)) {
          trackEvent('demo_launch', {
            event_category: 'demo_launch',
            event_label: `${demoId}_link`,
            demo_id: demoId,
            demo_surface: 'built_in_demo',
            link_url: parsed.href,
          });
          return;
        }
      }
      if (/\/demo-[a-z0-9-]+\.html/i.test(parsed.pathname)) {
        trackEvent('demo_launch', {
          event_category: 'demo_launch',
          event_label: parsed.pathname.replace(/\//g, ''),
          demo_id: normalizeIdentifier(parsed.pathname.replace(/^\//, '').replace(/\.html.*/, '')),
          demo_surface: 'built_in_demo_redirect',
          link_url: parsed.href,
        });
        return;
      }
    } catch (_) {
      /* ignore malformed anchor URL */
    }

    const isMailto = /^mailto:/i.test(rawHref);
    const isExternal =
      (anchor.protocol === 'http:' || anchor.protocol === 'https:') &&
      Boolean(anchor.hostname) &&
      anchor.hostname.toLowerCase() !== hostname;

    if (isMailto || isExternal) {
      trackEvent('outbound_click', {
        event_category: 'outbound_proof',
        link_url: isMailto ? 'mailto:[REDACTED_EMAIL]' : anchor.href,
        outbound: true,
        transport_type: 'beacon',
      });
    }
  }

  function initScrollDepth() {
    const path = window.location.pathname || '';
    if (!/\/projects\/[^/]+\/?/i.test(path)) return;
    const thresholds = [50, 90];
    const fired = new Set();
    let pending = false;

    const check = () => {
      pending = false;
      const scrollTop = window.scrollY || 0;
      if (scrollTop <= 0) return;
      const height = Math.max(document.documentElement?.scrollHeight || 0, document.body?.scrollHeight || 0);
      const vh = window.innerHeight || 0;
      if (height <= 0) return;
      const pct = Math.min(100, Math.round(((scrollTop + vh) / height) * 100));
      const projectId = resolveProjectId();
      thresholds.forEach((t) => {
        if (pct >= t && !fired.has(t)) {
          fired.add(t);
          trackEvent('scroll_depth', {
            event_category: 'case_study_engagement',
            event_label: `${projectId || 'case_study'}_${t}%`,
            project_id: projectId || undefined,
            percent_scrolled: t,
          });
        }
      });
    };

    window.addEventListener(
      'scroll',
      () => {
        if (fired.size >= thresholds.length || pending) return;
        pending = true;
        window.requestAnimationFrame(check);
      },
      { passive: true }
    );
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      window.dataLayer.push(arguments);
    };

  window.gtag('consent', 'default', {
    analytics_storage: consentStatus === 'accepted' ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500,
  });

  window.gtag('js', new Date());
  if (!isLocalOrTestEnv) {
    window.gtag('config', MEASUREMENT_ID, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: false,
    });
  }
  isBootstrapped = true;

  injectGtagScriptIfPermitted();

  if (!initialPageViewTracked) {
    initialPageViewTracked = true;
    if (consentStatus === 'accepted') {
      consentedPageViewSent = true;
    }
    trackEvent('page_view', {
      page_path: window.location.pathname || '/',
      page_title: document.title || '',
    });
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', handleDelegatedClick);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        flushQueue();
        initScrollDepth();
      });
    } else {
      flushQueue();
      initScrollDepth();
    }
  }

  window.trackEvent = trackEvent;
  window.PortfolioConsent = {
    getStatus: () => consentStatus,
    accept: () => setConsentStatus('accepted'),
    reject: () => setConsentStatus('rejected'),
    withdraw: () => setConsentStatus('rejected'),
    openPreferences: () => window.dispatchEvent(new CustomEvent('portfolio:open-consent')),
    subscribe: (cb) => {
      consentSubscribers.add(cb);
      return () => consentSubscribers.delete(cb);
    },
  };
  window.PortfolioAnalytics = {
    measurementId: MEASUREMENT_ID,
    telemetryMode,
    trackEvent,
    recordImpression,
    recordProjectSelect,
    recordSearch,
    getAttribution: () => ({ ...sessionAttribution }),
    getSessionLog: () => sessionEventLog.map((e) => ({ name: e.name, params: { ...e.params } })),
  };
})();
