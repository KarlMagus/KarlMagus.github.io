import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(__dirname, '..');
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

const DEMO_FILES = [
  '/demo-sql-finetuning.html',
  '/demo-etl-generator.html',
  '/demo-classroom-cv.html',
  '/demo-power-platform.html',
];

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
    'demo-etl-engine.js',
    'tokens.css',
    'demo-shell.css',
    'js/analytics.js',
    ...PROJECT_SLUGS.map((slug) => `projects/${slug}/index.html`),
    ...DEMO_FILES.map((d) => d.slice(1)),
  ];
  for (const rel of expectedFiles) {
    assert(fs.existsSync(path.join(distDir, rel)), `Missing expected build artifact: dist/${rel}`);
  }

  // Verify no private analytics-ops or backup artifacts inside Website/ or dist/
  assert(!fs.existsSync(path.join(websiteRoot, 'analytics-ops')), 'analytics-ops must NOT live inside Website/');
  assert(!fs.existsSync(path.join(distDir, 'analytics-ops')), 'analytics-ops must NOT enter dist/');
  assert(!fs.existsSync(path.join(distDir, 'backups')), 'backups must NOT enter dist/');

  // Scan dist HTML and built JS for em dashes, secrets, and banned/leaked strings
  const allDistFiles = collectFilesRecursive(distDir).filter((f) => /\.(html|js|css|xml|txt)$/i.test(f));
  const secretRegex = /AIzaSy[0-9A-Za-z_-]{20,}|GEMINI_API_KEY|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|BEGIN (?:RSA |EC )?PRIVATE KEY|AWS_SECRET_ACCESS_KEY/;
  const bannedCopyRegex = /non-technical|360 Capital|Nordic Health Group|\bSamako\b|\bMatrikel\b|\bVeinClear\b|Simulated Demo|Interactive FDE Accelerator|Yours Truly|~3 Years|ishraq-ahmad-737063315|world\(including|\bCareLoop\b|\bDocuChat\b/i;

  for (const file of allDistFiles) {
    let raw = fs.readFileSync(file, 'utf8');
    // Check secrets against raw unstripped output
    assert(!secretRegex.test(raw), `Secret pattern detected in ${path.relative(distDir, file)}`);

    // Strip external URLs before checking copy bans (keeps hosted repo URL slugs exempt while scanning all text)
    const stripped = raw
      .replace(/https:\/\/karlmagus\.github\.io\/[^\s"'<>`\\]+/g, '')
      .replace(/docuchat-enterprise-agentic-rag/g, '')
      .replace(/samako-support-copilot|matrikel-ops-poc|360cap-bridge|nhg-veinclear/g, '');

    if (/\.(html|xml|txt)$/i.test(file) || /index-[A-Za-z0-9_-]+\.js$/.test(file)) {
      assert(!/\u2014|&mdash;/.test(stripped), `Em dash found in ${path.relative(distDir, file)}`);
      assert(!bannedCopyRegex.test(stripped), `Banned or leaked string found in ${path.relative(distDir, file)}: ${stripped.match(bannedCopyRegex)?.[0]}`);
    }
  }

  // Verify robots.txt crawler directives and llms.txt contents
  const robotsTxt = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
  for (const bot of ['Googlebot', 'Bingbot', 'Google-Extended', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'GPTBot', 'ClaudeBot']) {
    assert(robotsTxt.includes(bot), `robots.txt missing ${bot} directive`);
  }
  const llmsTxt = fs.readFileSync(path.join(distDir, 'llms.txt'), 'utf8');
  for (const slug of PROJECT_SLUGS) {
    assert(llmsTxt.includes(slug), `llms.txt missing ${slug}`);
  }
}

async function runBrowserChecks(baseUrl) {
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Verify JS-disabled readability & navigation on homepage + all 16 project pages + legacy stub
    const noJsContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const noJsPage = await noJsContext.newPage();

    await noJsPage.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    const noJsText = await noJsPage.locator('body').innerText();
    assert(noJsText.includes('Improving how businesses operate through AI and automation.'), 'Hero headline missing without JS');
    assert(noJsText.includes('All 16 projects below are client-oriented projects'), 'Collective client framing missing without JS');
    assert(noJsText.includes('AI Strategy & Business Advisory') && noJsText.includes('Security & Governance'), 'Capabilities pillars missing without JS');
    const cardCountNoJs = await noJsPage.locator('[data-project-id]').count();
    assert.equal(cardCountNoJs, 16, `Expected 16 project cards without JS, got ${cardCountNoJs}`);

    for (const slug of PROJECT_SLUGS) {
      const resp = await noJsPage.goto(`${baseUrl}/projects/${slug}/`, { waitUntil: 'domcontentloaded' });
      assert.equal(resp?.status(), 200, `JS-off HTTP status != 200 for /projects/${slug}/`);
      const h1Text = await noJsPage.locator('h1').innerText();
      assert(h1Text.trim().length > 3, `Missing h1 without JS on /projects/${slug}/`);
    }
    await noJsContext.close();

    // 2. Verify Full Accessibility (axe-core WCAG AA), Console cleanliness, Overflow across ALL 21 primary pages at 1440x900
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('https://www.googletagmanager.com/**', (route) => route.abort('failed'));
    await context.route('https://formspree.io/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) })
    );
    const page = await context.newPage();

    const all21Routes = ['/', ...PROJECT_SLUGS.map((s) => `/projects/${s}/`), ...DEMO_FILES];
    for (const route of all21Routes) {
      const errors = [];
      const pageErrorListener = (err) => errors.push(`pageerror: ${err.message}`);
      const consoleListener = (msg) => {
        if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
      };
      page.on('pageerror', pageErrorListener);
      page.on('console', consoleListener);

      const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
      assert.equal(resp?.status(), 200, `HTTP status failed for ${route}`);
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

    // Check OG banner pixel dimensions in browser
    const ogDims = await page.evaluate(async () => {
      const img = new Image();
      img.src = '/og-banner.png';
      await img.decode();
      return { w: img.naturalWidth, h: img.naturalHeight };
    });
    assert.equal(ogDims.w, 1200, `Expected og-banner width 1200, got ${ogDims.w}`);
    assert.equal(ogDims.h, 630, `Expected og-banner height 630, got ${ogDims.h}`);

    // Verify no duplicate page_view after hydration and local_disabled telemetry mode
    const initTelemetry = await page.evaluate(() => ({
      mode: window.PortfolioAnalytics?.telemetryMode,
      events: window.PortfolioAnalytics?.getSessionLog() || [],
      consent: window.PortfolioConsent?.getStatus(),
    }));
    assert.equal(initTelemetry.mode, 'local_disabled', 'Telemetry MUST be local_disabled during local verification');
    assert.equal(initTelemetry.consent, 'unset');
    assert.equal(
      initTelemetry.events.filter((e) => e.name === 'page_view').length,
      1,
      'Must fire exactly 1 page_view without hydration duplicate'
    );

    // Track outbound gtag network calls and spy on window.gtag event dispatches
    let gtagNetworkHits = 0;
    await context.route('https://www.googletagmanager.com/**', (route) => {
      gtagNetworkHits += 1;
      route.abort('failed');
    });

    // Test Consent Accept -> Seed mock _ga cookie -> Withdraw flow -> Verify rejection & zero transmission
    await context.addCookies([
      { name: '_ga', value: 'GA1.1.123456.789', domain: '127.0.0.1', path: '/' },
      { name: '_gid', value: 'GA1.1.987654.321', domain: '127.0.0.1', path: '/' },
    ]);
    await page.getByRole('button', { name: 'Accept Analytics' }).click();
    assert.equal(await page.evaluate(() => window.PortfolioConsent?.getStatus()), 'accepted');

    await page.getByRole('button', { name: 'Privacy & Analytics' }).click();
    await page.getByRole('button', { name: 'Withdraw Consent' }).click();
    assert.equal(await page.evaluate(() => window.PortfolioConsent?.getStatus()), 'rejected');

    // Verify _ga/_gid cookies cleared and dataLayer updated analytics_storage to denied
    const cookiesAfterWithdraw = await context.cookies();
    assert.equal(
      cookiesAfterWithdraw.filter((c) => /^(_ga|_gid)/i.test(c.name)).length,
      0,
      'Withdrawing consent must clear existing GA cookies'
    );
    const consentDeniedUpdate = await page.evaluate(() =>
      (window.dataLayer || []).some(
        (entry) =>
          entry &&
          entry[0] === 'consent' &&
          entry[1] === 'update' &&
          entry[2]?.analytics_storage === 'denied'
      )
    );
    assert(consentDeniedUpdate, 'Withdrawing consent must emit gtag consent update denied');

    // Perform interaction while rejected and verify zero external gtag requests and consent_status === 'rejected'
    await page.evaluate(() => {
      window.__transmittedEventsWhileRejected = 0;
      const origGtag = window.gtag;
      window.gtag = function (...args) {
        if (args[0] === 'event') window.__transmittedEventsWhileRejected += 1;
        return origGtag.apply(this, args);
      };
    });
    await page.getByRole('button', { name: /Microsoft & Power Platform \(4\)/ }).click();
    assert.equal(gtagNetworkHits, 0, 'Must never fetch gtag.js when consent is rejected or local');
    assert.equal(
      await page.evaluate(() => window.__transmittedEventsWhileRejected),
      0,
      'Subsequent interactions must never call gtag event transmission after consent withdrawal'
    );
    await page.getByRole('button', { name: /All \(16\)/ }).click();

    // Test Discovery Search + Category Filters
    const searchInput = page.getByRole('searchbox');
    await searchInput.fill('Dataverse');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('[data-project-id]').count(), 1);
    await searchInput.fill('');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('[data-project-id]').count(), 16);

    await page.getByRole('button', { name: /Microsoft & Power Platform \(4\)/ }).click();
    assert.equal(await page.locator('[data-project-id]').count(), 4);
    await page.getByRole('button', { name: /All \(16\)/ }).click();
    assert.equal(await page.locator('[data-project-id]').count(), 16);

    // Verify desktop hero + project grid screenshots at y=0 and #projects
    if (fs.existsSync(artifactDir)) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_home.png'), fullPage: false });
      await page.locator('#projects').scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_grid.png'), fullPage: false });
    }

    // Test Formspree submission PII scrubbing + generate_lead trigger (mocked HTTP 200)
    await page.fill('#contactName', 'Secret Reviewer');
    await page.fill('#contactEmail', 'secret.reviewer@example.org');
    await page.selectOption('#contactEnquiryType', 'Consulting & implementation');
    await page.fill('#contactBrief', 'We would like to discuss workflow automation across our finance operations.');
    await page.getByRole('button', { name: 'Send Message' }).click();
    await page.waitForTimeout(200);

    const statusText = await page.locator('#formStatus').innerText();
    assert(statusText.includes('Thank you for getting in touch'), 'Contact form success state not displayed');
    const postSubmitLog = await page.evaluate(() => JSON.stringify(window.PortfolioAnalytics?.getSessionLog() || []));
    assert(postSubmitLog.includes('generate_lead'), 'generate_lead missing after Formspree HTTP 200');
    assert(!postSubmitLog.includes('Secret Reviewer') && !postSubmitLog.includes('secret.reviewer@example.org'), 'PII leaked into analytics log!');

    // 4. Verify Mobile Viewport (390x844) Zero Overflow & Screenshots
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(200);
    const mobileOverflow = await mobilePage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert(!mobileOverflow, 'Horizontal overflow detected on mobile 390x844');
    if (fs.existsSync(artifactDir)) {
      await mobilePage.screenshot({ path: path.join(artifactDir, 'verify_mobile_home.png'), fullPage: false });
    }
    await mobileContext.close();

    // 5. Verify Interactive Built-In Demos & Hash Deep Links + Legacy Redirects
    await page.goto(`${baseUrl}/demo-sql-finetuning.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Compare SQL Outputs/i }).click();
    await page.waitForTimeout(350);
    const fineSql = await page.locator('#finetunedModelOutput').innerText();
    assert(fineSql.includes('SELECT'), 'SQL demo did not render comparison SQL output');

    await page.goto(`${baseUrl}/demo-etl-generator.html`, { waitUntil: 'domcontentloaded' });
    const etlLoaded = await page.evaluate(() => Boolean(window.ETLEngine && window.ETLEngine.PRESET_DATASETS));
    assert(etlLoaded, 'window.ETLEngine failed to load on demo-etl-generator.html');
    await page.locator('#runPipelineBtn').click();
    await page.waitForTimeout(1300);
    const preChecks = await page.locator('#preChecksList').innerText();
    assert(preChecks.length > 20, 'ETL demo did not render pre-flight checks');

    await page.goto(`${baseUrl}/demo-classroom-cv.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /00:16 Phone Distraction/i }).click();
    const scoreText = await page.locator('#liveScoreText').innerText();
    assert(scoreText.includes('%'), 'Classroom CV score gauge missing %');

    await page.goto(`${baseUrl}/demo-power-platform.html#sharepoint`, { waitUntil: 'domcontentloaded' });
    const sharepointActive = await page.locator('#tab-sharepoint').evaluate((el) => el.classList.contains('active'));
    assert(sharepointActive, 'Power Platform #sharepoint hash tab did not activate');
    if (fs.existsSync(artifactDir)) {
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_demo.png'), fullPage: false });
    }

    await page.goto(`${baseUrl}/project-detail.html?id=mapping-to-sql-gemma`, { waitUntil: 'networkidle' });
    assert(page.url().includes('/projects/mapping-to-sql-gemma/'), `Legacy redirect failed: ${page.url()}`);

    await page.goto(`${baseUrl}/projects/multilingual-customer-support-copilot/`, { waitUntil: 'domcontentloaded' });
    if (fs.existsSync(artifactDir)) {
      await page.screenshot({ path: path.join(artifactDir, 'verify_desktop_project.png'), fullPage: false });
    }

    await context.close();
  } finally {
    await browser.close();
  }
}

runStaticScans();
const { server, baseUrl } = await startStaticServer();
try {
  await runBrowserChecks(baseUrl);
  console.log('ALL VERIFICATION CHECKS PASSED (static scans, zero-JS, 21x axe-core WCAG AA, consent, attribution, PII redaction, 4 demos, redirects, mobile & desktop overflow).');
} finally {
  server.close();
}
