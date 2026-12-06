import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(path.join(publicDir, 'js'), { recursive: true });

// 1. Copy authoritative 3-layer tokens.css into public/
const tokensSource = fs.readFileSync(path.join(rootDir, 'src/styles/tokens.css'), 'utf8');
fs.writeFileSync(path.join(publicDir, 'tokens.css'), tokensSource, 'utf8');

// 2. Write crisp geometric IA SVG favicon
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect x="1" y="1" width="30" height="30" rx="6" fill="#141210" stroke="#c4a574" stroke-width="1.5" />
  <path d="M10.5 22V10M15.5 22L19.5 10L23.5 22M16.8 18.2H22.2" stroke="#c4a574" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
</svg>
`;
fs.writeFileSync(path.join(publicDir, 'favicon.svg'), faviconSvg, 'utf8');

// 3. Render 1200x630 OpenGraph banner PNG via Playwright if available and missing/stale
const ogPngPath = path.join(publicDir, 'og-banner.png');
const ogHtmlPath = path.join(__dirname, 'og-banner.html');
if (fs.existsSync(ogHtmlPath)) {
  try {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await page.goto('file://' + ogHtmlPath.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: ogPngPath, type: 'png' });
    await browser.close();
  } catch (err) {
    if (!fs.existsSync(ogPngPath)) {
      console.warn('[prepare-static-shell] Warning: could not render og-banner.png yet:', err.message);
    }
  }
}

console.log('Prepared static shell assets (tokens.css, favicon.svg, og-banner.png).');
