import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(__dirname, '..');
const portfolioRoot = path.resolve(websiteRoot, '..');
const distDir = path.join(websiteRoot, 'dist');
const artifactDir =
  process.env.SCREENSHOT_DIR ||
  'C:\\Users\\karlm\\.gemini\\antigravity\\brain\\c8fbd4df-2fb6-429c-a5e3-300227caad22';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const PROJECT_SLUGS = [
  'mapping-to-sql-gemma',
  'enterprise-json-query-enhancer',
  'ai-classroom-monitor',
  'ai-healthcare-scribe',
  'ai-quiz-generation-saas',
  'enterprise-pms-innovation-analytics',
  'autonomous-social-content-engine',
  'docuchat-enterprise-agentic-rag',
  'power-apps-leave-expense-portal',
  'dataverse-hr-onboarding-tracker',
  'canvas-app-performance-rescue',
  'copilot-studio-hr-it-policy-bot',
  'multilingual-customer-support-copilot',
  'nordic-property-ops-statutory-gate',
  'eu-dealflow-crm-sync-engine',
  'multi-country-clinical-intake-clearance',
];

const DEMO_SLUGS = [
  'support-copilot',
  'property-statutory-gate',
  'dealflow-crm-sync',
  'clinical-intake-clearance',
  'sql-generation',
  'spark-etl-compiler',
  'classroom-analytics',
  'm365-power-platform',
];

const LEGACY_REDIRECT_SHIMS = [
  { legacy: '/demo-sql-finetuning.html', target: '/demos/sql-generation/' },
  { legacy: '/demo-etl-generator.html', target: '/demos/spark-etl-compiler/' },
  { legacy: '/demo-classroom-cv.html', target: '/demos/classroom-analytics/' },
  { legacy: '/demo-power-platform.html#dataverse', target: '/demos/m365-power-platform/#dataverse' },
];

const PROSPECT_LEAK_REGEX =
  /non-technical|technical reviewer|\bsamako\b|\bmatrikel\b|bredgade\s*14a|360cap|360bridge|360\s*capital|poli360|polimi|nordic\s*health\s*group|\bnhg\b|\bveinclear\b|vaatzorgkliniek|dansk\s*venecenter|uk\s*vein\s*care|åderbråcksklinikerna|åreknuteklinikkene|font-awesome|cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome|Simulated Demo|Interactive FDE Accelerator|Yours Truly|~3 Years|ishraq-ahmad-737063315|world\(including|\bCareLoop\b|\bDocuChat\b/i;

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0].split('#')[0];
    let targetPath = path.join(distDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
    if (fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
      targetPath = path.join(targetPath, 'index.html');
    }
    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(targetPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(targetPath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function collectFilesRecursive(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function runStaticScans() {
  assert(fs.existsSync(distDir), 'dist/ directory must exist');
  const expectedFiles = [
    'index.html',
    'Ishraq_Ahmad_Resume.pdf',
    'Ishraq_Photo.jpg',
    'og-banner.png',
    'favicon.svg',
    'robots.txt',
    'sitemap.xml',
    'llms.txt',
    'project-detail.html',
    'tokens.css',
    'js/analytics.js',
    ...PROJECT_SLUGS.map((slug) => `projects/${slug}/index.html`),
    ...DEMO_SLUGS.map((slug) => `demos/${slug}/index.html`),
    'demo-sql-finetuning.html',
    'demo-etl-generator.html',
    'demo-classroom-cv.html',
    'demo-power-platform.html',
  ];
  for (const rel of expectedFiles) {
    assert(fs.existsSync(path.join(distDir, rel)), `Missing expected build artifact: dist/${rel}`);
  }

  // Verify code-splitting emitted lazy JS chunks for the 8 demos
  const assetJsFiles = fs.readdirSync(path.join(distDir, 'assets')).filter((f) => f.endsWith('.js'));
  assert(
    assetJsFiles.length >= 9,
    `Expected main index chunk + 8 lazy demo chunks (>=9 .js files), got ${assetJsFiles.length}`
  );

  // Verify no private analytics-ops or backup artifacts inside Website/ or dist/
  assert(!fs.existsSync(path.join(websiteRoot, 'analytics-ops')), 'analytics-ops must NOT live inside Website/');
  assert(!fs.existsSync(path.join(distDir, 'analytics-ops')), 'analytics-ops must NOT enter dist/');
  assert(!fs.existsSync(path.join(distDir, 'backups')), 'backups must NOT enter dist/');

  // Scan ALL dist HTML/JS/CSS/XML/TXT for secrets, prospect/subsidiary leaks, em dashes, and banned copy
  const allDistFiles = collectFilesRecursive(distDir).filter((f) => /\.(html|js|css|xml|txt)$/i.test(f));
  const secretRegex =
    /AIzaSy[0-9A-Za-z_-]{20,}|GEMINI_API_KEY|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|BEGIN (?:RSA |EC )?PRIVATE KEY|AWS_SECRET_ACCESS_KEY/;

  for (const file of allDistFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    assert(!secretRegex.test(raw), `Secret pattern detected in ${path.relative(distDir, file)}`);

    // Exempt only the pre-existing case-study URL slug `docuchat-enterprise-agentic-rag`
    const stripped = raw.replace(/docuchat-enterprise-agentic-rag/g, '');
    if (/\.(html|xml|txt)$/i.test(file) || (/assets\/.*\.js$/i.test(file.replace(/\\/g, '/')))) {
      if (/\.(html|xml|txt)$/i.test(file) || /index-|Demo|SupportCopilot|PropertyStatutory|DealflowCrm|ClinicalIntake|SqlGeneration|SparkEtl|ClassroomAnalytics|M365PowerPlatform/.test(path.basename(file))) {
        assert(!/\u2014|&mdash;/.test(stripped), `Em dash found in ${path.relative(distDir, file)}`);
      }
      assert(
        !PROSPECT_LEAK_REGEX.test(stripped),
        `Leaked prospect, CDN, or banned string in ${path.relative(distDir, file)}: ${stripped.match(PROSPECT_LEAK_REGEX)?.[0]}`
      );
    }
  }

  // Scan neutral section of portfolio-ai-worker/src/projects.ts if present in workspace
  const workerProjectsPath = path.join(portfolioRoot, 'portfolio-ai-worker', 'src', 'projects.ts');
  if (fs.existsSync(workerProjectsPath)) {
    const workerSrc = fs.readFileSync(workerProjectsPath, 'utf8');
    const neutralMarker = workerSrc.indexOf('"support-copilot":');
    assert(neutralMarker !== -1, 'Neutral Worker endpoints missing from portfolio-ai-worker/src/projects.ts');
    const neutralSection = workerSrc.slice(neutralMarker).replace(/SAMAKO_SYNTHETIC_KB/g, 'CLEAN_HOME_KB');
    const workerLeakRx = /360\s*capital|nordic\s*health\s*group|\bsamako\b|\bmatrikel\b|\bveinclear\b/i;
    assert(
      !workerLeakRx.test(neutralSection),
      `Prospect string leaked into neutral portfolio-ai-worker section: ${neutralSection.match(workerLeakRx)?.[0]}`
    );
  }

  // Verify robots.txt, sitemap.xml, and llms.txt reference new canonical /demos/<slug>/ URLs
  const robotsTxt = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
  for (const bot of ['Googlebot', 'Bingbot', 'Google-Extended', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'GPTBot', 'ClaudeBot']) {
    assert(robotsTxt.includes(bot), `robots.txt missing ${bot} directive`);
  }
  const llmsTxt = fs.readFileSync(path.join(distDir, 'llms.txt'), 'utf8');
  const sitemapXml = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  for (const slug of PROJECT_SLUGS) {
    assert(llmsTxt.includes(slug), `llms.txt missing project ${slug}`);
  }
  assert(
    llmsTxt.includes('(Production Deployment)') &&
      llmsTxt.includes('(Client Delivery)') &&
      llmsTxt.includes('(Proof of Concept)'),
    'llms.txt missing implementation maturity labels'
  );
  for (const dSlug of DEMO_SLUGS) {
    assert(llmsTxt.includes(`/demos/${dSlug}/`), `llms.txt missing demo /demos/${dSlug}/`);
    assert(sitemapXml.includes(`/demos/${dSlug}/`), `sitemap.xml missing demo /demos/${dSlug}/`);
  }

  // Verify Person.sameAs excludes product URLs and SSR demo HTML includes welcomeSummary
  const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const personSameAsMatch = homeHtml.match(/"sameAs":\[([^\]]+)\]/);
  assert(personSameAsMatch, 'Person.sameAs missing in dist/index.html JSON-LD');
  assert(
    !personSameAsMatch[1].includes('compelion.com') && !personSameAsMatch[1].includes('quizentia.com'),
    `Product URLs should not appear in Person.sameAs: ${personSameAsMatch[1]}`
  );
  const supportDemoHtml = fs.readFileSync(path.join(distDir, 'demos', 'support-copilot', 'index.html'), 'utf8');
  assert(
    supportDemoHtml.includes('1. Review Any Language') && supportDemoHtml.includes('3. Honest Frozen Eval'),
    'SSR demo fallback missing welcomePillars static content'
  );
}

async function runBrowserChecks(baseUrl) {
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Verify JS-disabled readability & navigation on homepage + all 16 project pages + all 8 demo shells
    const noJsContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const noJsPage = await noJsContext.newPage();

    await noJsPage.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    const noJsText = await noJsPage.locator('body').innerText();
    assert(noJsText.includes('Improving how businesses operate through AI and automation.'), 'Hero headline missing without JS');
    assert(noJsText.includes("A selection of solutions I've designed and built across industries"), 'Projects intro framing missing without JS');
    assert(noJsText.includes('AI Strategy & Business Advisory') && noJsText.includes('Security & Governance'), 'Capabilities pillars missing without JS');
    const cardCountNoJs = await noJsPage.locator('[data-project-id]').count();
    assert.equal(cardCountNoJs, 16, `Expected 16 project cards without JS, got ${cardCountNoJs}`);
    await noJsPage.locator('summary', { hasText: 'Explore all 16 projects' }).click();
    assert(
      await noJsPage.locator('[data-project-id="enterprise-json-query-enhancer"]').isVisible(),
      'Remaining project cards must expand natively without JS'
    );

    for (const slug of [...PROJECT_SLUGS.map((s) => `/projects/${s}/`), ...DEMO_SLUGS.map((d) => `/demos/${d}/`)]) {
      const resp = await noJsPage.goto(`${baseUrl}${slug}`, { waitUntil: 'domcontentloaded' });
      assert.equal(resp?.status(), 200, `JS-off HTTP status != 200 for ${slug}`);
      const h1Text = await noJsPage.locator('h1').innerText();
      assert(h1Text.trim().length > 3, `Missing h1 without JS on ${slug}`);
    }
    await noJsContext.close();

    // 2. Full Accessibility (axe-core WCAG AA), Console cleanliness, Overflow across ALL 25 routes at 1440x900
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('https://www.googletagmanager.com/**', (route) => route.abort('failed'));
    await context.route('https://static.cloudflareinsights.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
    );
    await context.route('https://formspree.io/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) })
    );
    await context.route('https://karldemoprojects.karlmagus.workers.dev/**', (route) =>
      route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'RATE_LIMIT_EXCEEDED' }) })
    );
    const page = await context.newPage();

    const allRoutes = [
      '/',
      ...PROJECT_SLUGS.map((s) => `/projects/${s}/`),
      ...DEMO_SLUGS.map((d) => `/demos/${d}/`),
    ];
    for (const route of allRoutes) {
      const errors = [];
      const pageErrorListener = (err) => errors.push(`pageerror: ${err.message}`);
      const consoleListener = (msg) => {
        if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
      };
      page.on('pageerror', pageErrorListener);
      page.on('console', consoleListener);

      const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
      assert.equal(resp?.status(), 200, `HTTP status failed for ${route}`);
      if (route.startsWith('/demos/')) {
        await page.getByRole('dialog').waitFor({ timeout: 5000 });
        await page.waitForTimeout(100);
        const axeModal = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        const severeModal = axeModal.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
        assert.equal(
          severeModal.length,
          0,
          `WCAG AA violations on WelcomeModal for ${route}: ${JSON.stringify(severeModal.map((v) => v.id))}`
        );
        await page.getByRole('button', { name: /Start .* Guided Tour/i }).click();
        await page.locator('[data-testid="tour-coachmark"]').waitFor({ timeout: 5000 });
      }
      await page.waitForTimeout(150);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert(!overflow, `Horizontal overflow at 1440x900 on ${route}`);

      const axeResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const severe = axeResults.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
      assert.equal(
        severe.length,
        0,
        `WCAG AA serious/critical violations on ${route}: ${JSON.stringify(severe.map((v) => v.id))}`
      );
      assert.equal(errors.length, 0, `Runtime/console errors on ${route}: ${errors.join('; ')}`);

      page.off('pageerror', pageErrorListener);
      page.off('console', consoleListener);
    }

    // 3. Homepage Interactive Verification: JSON-LD, Discovery Search/Filters, Consent Controls, Analytics, Formspree Mock
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(200);

    const ogDims = await page.evaluate(async () => {
      const img = new Image();
      img.src = '/og-banner.png';
      await img.decode();
      return { w: img.naturalWidth, h: img.naturalHeight };
    });
    assert.equal(ogDims.w, 1200, `Expected og-banner width 1200, got ${ogDims.w}`);
    assert.equal(ogDims.h, 630, `Expected og-banner height 630, got ${ogDims.h}`);

    const initTelemetry = await page.evaluate(() => ({
      mode: window.PortfolioAnalytics?.telemetryMode,
      events: window.PortfolioAnalytics?.getSessionLog() || [],
      consent: window.PortfolioConsent?.getStatus(),
    }));
    assert.equal(initTelemetry.mode, 'local_disabled');
    assert.equal(initTelemetry.consent, 'unset');
    assert.equal(initTelemetry.events.filter((e) => e.name === 'page_view').length, 1);

    let gtagNetworkHits = 0;
    await context.route('https://www.googletagmanager.com/**', (route) => {
      gtagNetworkHits += 1;
      route.abort('failed');
    });

    await context.addCookies([
      { name: '_ga', value: 'GA1.1.123456.789', domain: '127.0.0.1', path: '/' },
      { name: '_gid', value: 'GA1.1.987654.321', domain: '127.0.0.1', path: '/' },
    ]);
    await page.getByRole('button', { name: 'Accept Analytics' }).click();
    assert.equal(await page.evaluate(() => window.PortfolioConsent?.getStatus()), 'accepted');
    const acceptedPageViews = await page.evaluate(() =>
      (window.PortfolioAnalytics?.getSessionLog() || []).filter(
        (e) => e.name === 'page_view' && e.params?.consent_status === 'accepted'
      ).length
    );
    assert.equal(acceptedPageViews, 1, 'Accepting consent should record exactly 1 consented landing page_view');
    await page.evaluate(() => window.PortfolioConsent?.accept());
    const acceptedPageViewsAfterRepeat = await page.evaluate(() =>
      (window.PortfolioAnalytics?.getSessionLog() || []).filter(
        (e) => e.name === 'page_view' && e.params?.consent_status === 'accepted'
      ).length
    );
    assert.equal(acceptedPageViewsAfterRepeat, 1, 'Repeating accept() must not duplicate landing page_view');

    await page.getByRole('button', { name: 'Privacy & Analytics' }).click();
    await page.getByRole('button', { name: 'Withdraw Consent' }).click();
    assert.equal(await page.evaluate(() => window.PortfolioConsent?.getStatus()), 'rejected');

    const cookiesAfterWithdraw = await context.cookies();
    assert.equal(cookiesAfterWithdraw.filter((c) => /^(_ga|_gid)/i.test(c.name)).length, 0);

    await page.evaluate(() => {
      window.__transmittedEventsWhileRejected = 0;
      const origGtag = window.gtag;
      window.gtag = function (...args) {
        if (args[0] === 'event') window.__transmittedEventsWhileRejected += 1;
        return origGtag.apply(this, args);
      };
    });
    const searchInput = page.getByRole('searchbox');
    await searchInput.fill('Dataverse');
    await page.waitForTimeout(100);
    assert.equal(gtagNetworkHits, 0);
    assert.equal(await page.evaluate(() => window.__transmittedEventsWhileRejected), 0);
    await searchInput.fill('');
    await page.waitForTimeout(100);

    // Verify category pills are removed, curated 6 + disclosure + smart search + state restoration
    assert.equal(
      await page.locator('[aria-label="Optional category convenience filters"]').count(),
      0,
      'Category filter pills should be removed'
    );
    const getVisibleProjectIds = () =>
      page
        .locator('[data-project-id]:visible')
        .evaluateAll((els) => els.map((el) => el.getAttribute('data-project-id')));

    assert.deepEqual(await getVisibleProjectIds(), [
      'enterprise-pms-innovation-analytics',
      'mapping-to-sql-gemma',
      'power-apps-leave-expense-portal',
      'docuchat-enterprise-agentic-rag',
      'ai-healthcare-scribe',
      'ai-quiz-generation-saas',
    ]);
    assert.equal(
      (await page.locator('#projects [role="status"]').innerText()).trim(),
      '',
      'Results counter must stay hidden when no search is active'
    );

    await searchInput.fill('Dataverse');
    await page.waitForTimeout(100);
    assert.deepEqual(await getVisibleProjectIds(), ['dataverse-hr-onboarding-tracker']);
    assert.equal((await page.locator('#projects [role="status"]').innerText()).trim(), '1 matching project');

    await searchInput.fill('banking');
    await page.waitForTimeout(100);
    assert.deepEqual(await getVisibleProjectIds(), ['mapping-to-sql-gemma']);

    await searchInput.fill('improve existing software');
    await page.waitForTimeout(100);
    assert.deepEqual(await getVisibleProjectIds(), ['canvas-app-performance-rescue']);

    await searchInput.fill('automate employee requests');
    await page.waitForTimeout(100);
    assert.deepEqual(await getVisibleProjectIds(), [
      'power-apps-leave-expense-portal',
      'dataverse-hr-onboarding-tracker',
      'copilot-studio-hr-it-policy-bot',
    ]);

    await searchInput.fill('handle repetitive customer enquiries');
    await page.waitForTimeout(100);
    const enquiryMatches = await getVisibleProjectIds();
    for (const expectedId of [
      'ai-healthcare-scribe',
      'copilot-studio-hr-it-policy-bot',
      'multilingual-customer-support-copilot',
    ]) {
      assert(enquiryMatches.includes(expectedId), `Expected ${expectedId} for enquiry query`);
    }

    await searchInput.fill('process financial documents');
    await page.waitForTimeout(100);
    const financialMatches = await getVisibleProjectIds();
    for (const expectedId of [
      'mapping-to-sql-gemma',
      'enterprise-json-query-enhancer',
      'docuchat-enterprise-agentic-rag',
      'power-apps-leave-expense-portal',
    ]) {
      assert(financialMatches.includes(expectedId), `Expected ${expectedId} for financial document query`);
    }

    await searchInput.fill('reduce administrative workload');
    await page.waitForTimeout(100);
    const adminMatches = await getVisibleProjectIds();
    assert(
      adminMatches.includes('power-apps-leave-expense-portal') && adminMatches.includes('mapping-to-sql-gemma'),
      'Expected workload reduction matches'
    );

    await searchInput.fill('zzzz_no_match_zzz');
    await page.waitForTimeout(100);
    assert.equal((await getVisibleProjectIds()).length, 0);
    await page.getByRole('button', { name: 'Clear search' }).first().click();
    await page.waitForTimeout(100);
    assert.equal((await getVisibleProjectIds()).length, 6);
    assert.equal((await page.locator('#projects [role="status"]').innerText()).trim(), '');

    // Expand all 16, run WCAG AA check on expanded grid, search while expanded, then clear search and verify expanded state restores
    await page.locator('summary', { hasText: 'Explore all 16 projects' }).click();
    await page.waitForTimeout(100);
    assert.equal((await getVisibleProjectIds()).length, 16);
    assert(await page.locator('summary', { hasText: 'Show less' }).isVisible());

    const axeExpanded = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const severeExpanded = axeExpanded.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    assert.equal(
      severeExpanded.length,
      0,
      `WCAG AA serious/critical violations on expanded projects grid: ${JSON.stringify(severeExpanded.map((v) => v.id))}`
    );

    await searchInput.fill('banking');
    await page.waitForTimeout(100);
    assert.deepEqual(await getVisibleProjectIds(), ['mapping-to-sql-gemma']);
    await searchInput.fill('');
    await page.waitForTimeout(100);
    assert.equal((await getVisibleProjectIds()).length, 16, 'Clearing search must restore previously expanded state');
    assert(await page.locator('summary', { hasText: 'Show less' }).isVisible());

    await page.locator('summary', { hasText: 'Show less' }).click();
    await page.waitForTimeout(100);
    assert.equal((await getVisibleProjectIds()).length, 6);

    if (fs.existsSync(artifactDir)) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_home.png'), fullPage: false });
      await page.locator('#projects').scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_grid.png'), fullPage: false });
    }

    // Strict Formspree confirmation: HTTP 200 without { ok: true } must NOT fire generate_lead
    await context.unroute('https://formspree.io/**');
    await context.route('https://formspree.io/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, errors: [{ message: 'Unconfirmed submission' }] }),
      })
    );
    await page.fill('#contactName', 'Secret Reviewer');
    await page.fill('#contactEmail', 'secret.reviewer@example.org');
    await page.selectOption('#contactEnquiryType', 'Consulting & implementation');
    await page.fill('#contactBrief', 'We would like to discuss workflow automation across our finance operations.');
    await page.getByRole('button', { name: 'Send Message' }).click();
    await page.waitForTimeout(150);
    const rejectedLeadLog = await page.evaluate(() => JSON.stringify(window.PortfolioAnalytics?.getSessionLog() || []));
    assert(!rejectedLeadLog.includes('generate_lead'), 'generate_lead must not fire when Formspree ok !== true');

    // Confirmed Formspree { ok: true } fires generate_lead exactly once without PII
    await context.unroute('https://formspree.io/**');
    await context.route('https://formspree.io/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) })
    );
    await page.getByRole('button', { name: 'Send Message' }).click();
    await page.waitForTimeout(200);
    const statusText = await page.locator('#formStatus').innerText();
    assert(statusText.includes('Thank you for getting in touch'));
    const postSubmitLog = await page.evaluate(() => JSON.stringify(window.PortfolioAnalytics?.getSessionLog() || []));
    assert(postSubmitLog.includes('generate_lead'));
    assert(!postSubmitLog.includes('Secret Reviewer') && !postSubmitLog.includes('secret.reviewer@example.org'));

    // 4. Mobile Viewport (390x844) Zero Overflow across homepage + ALL 8 demos
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileContext.newPage();
    for (const mRoute of ['/', ...DEMO_SLUGS.map((d) => `/demos/${d}/`)]) {
      await mobilePage.goto(`${baseUrl}${mRoute}`, { waitUntil: 'domcontentloaded' });
      if (mRoute.startsWith('/demos/')) {
        await mobilePage.getByRole('dialog').waitFor({ timeout: 5000 });
        const modalOverflow = await mobilePage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        assert(!modalOverflow, `Horizontal overflow on mobile WelcomeModal 390x844 for ${mRoute}`);
        await mobilePage.getByRole('button', { name: /Start .* Guided Tour/i }).click();
        await mobilePage.locator('[data-testid="tour-coachmark"]').waitFor({ timeout: 5000 });
      }
      await mobilePage.waitForTimeout(150);
      const mobileOverflow = await mobilePage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert(!mobileOverflow, `Horizontal overflow detected on mobile 390x844 for ${mRoute}`);
    }
    if (fs.existsSync(artifactDir)) {
      await mobilePage.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
      await mobilePage.waitForTimeout(150);
      await mobilePage.screenshot({ path: path.join(artifactDir, 'verify_mobile_home.png'), fullPage: false });
      await mobilePage.locator('#projects').scrollIntoViewIfNeeded();
      await mobilePage.waitForTimeout(150);
      await mobilePage.screenshot({ path: path.join(artifactDir, 'verify_mobile_grid.png'), fullPage: false });
    }
    await mobileContext.close();

    // 5. Interactive Verification of Unified Demos, Theme Toggle, Drawer, and Legacy Redirects
    for (const redir of LEGACY_REDIRECT_SHIMS) {
      await page.goto(`${baseUrl}${redir.legacy}`, { waitUntil: 'networkidle' });
      assert(page.url().includes(redir.target), `Legacy demo redirect failed: ${redir.legacy} -> ${page.url()}`);
      await page.locator('[role="tablist"]').waitFor({ timeout: 5000 });
    }
    const dataverseTabSelected = await page.getByRole('tab', { name: /Dataverse & Live Teams Bot/i }).getAttribute('aria-selected');
    assert.equal(dataverseTabSelected, 'true', '#dataverse hash did not activate Tab 3 after redirect');

    await page.goto(`${baseUrl}/demos/spark-etl-compiler/`, { waitUntil: 'domcontentloaded' });
    await page.locator('[role="tablist"]').waitFor({ timeout: 5000 });
    const bodyEtl = await page.locator('body').innerText();
    assert(bodyEtl.includes('SELECT') && bodyEtl.includes('10 / 10 Checks Armed'), 'Spark ETL compiler did not render SQL + 10 checks');

    await page.goto(`${baseUrl}/demos/classroom-analytics/`, { waitUntil: 'domcontentloaded' });
    await page.locator('[role="tablist"]').waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: /00:16 Phone Distraction/i }).click();
    const scoreText = await page.locator('#cvLiveScoreText').innerText();
    assert(scoreText.includes('%'), 'Classroom CV score missing %');

    await page.goto(`${baseUrl}/demos/sql-generation/`, { waitUntil: 'domcontentloaded' });
    await page.locator('[role="tablist"]').waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    await page.waitForTimeout(150);
    const axeLight = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const severeLight = axeLight.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    assert.equal(
      severeLight.length,
      0,
      `WCAG AA serious/critical violations on /demos/sql-generation/ (light): ${JSON.stringify(severeLight.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })))}`
    );

    await context.route('https://karldemoprojects.karlmagus.workers.dev/**', (route) => route.abort('failed'));
    await page.goto(`${baseUrl}/demos/support-copilot/`, { waitUntil: 'domcontentloaded' });
    await page.locator('[role="tablist"]').waitFor({ timeout: 5000 });
    await page.getByRole('tab', { name: /Live Ticket Sandbox/i }).click();
    await page.getByRole('button', { name: /Run Redaction, Gate & Draft/i }).click();
    await page.getByText(/PII Masked Locally:/i).waitFor({ timeout: 5000 });
    assert((await page.locator('body').innerText()).includes('PII Masked Locally'), 'Support sandbox did not confirm local PII masking');
    await page.getByRole('button', { name: /Under the Hood/i }).click();
    await page.waitForTimeout(150);
    const drawerVisible = await page.getByText(/Support Copilot/i).first().isVisible();
    assert(drawerVisible, 'Under the Hood drawer failed to open');
    if (fs.existsSync(artifactDir)) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_demo.png'), fullPage: false });
    }

    await page.goto(`${baseUrl}/demos/clinical-intake-clearance/`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-testid="tour-coachmark"]').waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: /Start Guide/i }).click();
    await page.getByRole('dialog').waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: /Start 60-Second Guided Tour/i }).click();
    await page.getByRole('switch', { name: /Toggle redesigned clinic workflow/i }).click();
    await page.getByText(/Completed · Try It \| Step 1/i).waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByText(/Guide 2 of 4/i).waitFor({ timeout: 5000 });

    await page.goto(`${baseUrl}/project-detail.html?id=mapping-to-sql-gemma`, { waitUntil: 'networkidle' });
    assert(page.url().includes('/projects/mapping-to-sql-gemma/'), `Legacy redirect failed: ${page.url()}`);

    await page.goto(`${baseUrl}/projects/multilingual-customer-support-copilot/`, { waitUntil: 'domcontentloaded' });
    const navHrefs = await page
      .locator('nav[aria-label="Primary navigation"] a')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href') || ''));
    assert.equal(navHrefs.length, 5, 'Expected 5 primary navigation links on project detail page');
    for (const h of navHrefs) {
      assert(h.startsWith('/'), `Broken relative hash link "${h}" found in project page Navbar`);
    }
    if (fs.existsSync(artifactDir)) {
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_project.png'), fullPage: false });
    }
    await page.locator('nav[aria-label="Primary navigation"] a', { hasText: 'About' }).click();
    await page.waitForURL((url) => url.pathname === '/' && url.hash === '#about', { timeout: 5000 });
    assert(await page.locator('#about').isVisible(), 'Clicking About from project page did not land on homepage #about section');

    await context.close();
  } finally {
    await browser.close();
  }
}

runStaticScans();
const { server, baseUrl } = await startStaticServer();
try {
  await runBrowserChecks(baseUrl);
  console.log(
    'ALL VERIFICATION CHECKS PASSED (static scans, zero prospect leaks, code-split chunks, zero-JS, 25x axe-core WCAG AA, light+dark demo checks, consent, attribution, PII redaction, 8 unified demos, redirects, 1440x900 & 390x844 overflow).'
  );
} finally {
  server.close();
}
