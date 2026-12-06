import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const ssrEntryPath = path.join(rootDir, '.ssr', 'entry-server.js');
const siteUrl = 'https://karlmagus.github.io';

const { renderRoute, PORTFOLIO_PROJECTS, DEMO_CATALOG } = await import(pathToFileURL(ssrEntryPath).href);
const templateHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

const gscVerification = process.env.VITE_GSC_VERIFICATION || '';
const bingVerification = process.env.VITE_BING_VERIFICATION || '';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildVerificationMeta() {
  const tags = [];
  if (gscVerification) {
    tags.push(`<meta name="google-site-verification" content="${escapeHtml(gscVerification)}" />`);
  }
  if (bingVerification) {
    tags.push(`<meta name="msvalidate.01" content="${escapeHtml(bingVerification)}" />`);
  }
  return tags.join('\n    ');
}

function buildHomeJsonLd() {
  const payload = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${siteUrl}/#person`,
        name: 'Ishraq Ahmad',
        url: `${siteUrl}/`,
        image: `${siteUrl}/Ishraq_Photo.jpg`,
        jobTitle: 'AI Implementation & Automation Specialist',
        description:
          'AI Implementation and Automation Specialist focusing on Business Process Optimisation, AI Enablement, Systems Integration, and independent end-to-end solution delivery.',
        email: 'mailto:ishraq_ahmad@outlook.com',
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: 'Jamia Hamdard University',
        },
        sameAs: [
          'https://www.linkedin.com/in/ishraqahmad/',
          'https://github.com/KarlMagus/',
          'https://compelion.com',
          'https://quizentia.com',
        ],
        knowsAbout: [
          'Business Process Optimisation',
          'AI Implementation & Automation',
          'Enterprise Systems Integration',
          'Microsoft Power Platform',
          'AI Enablement & Corporate Training',
          'Python & LLM Applications',
          'Retrieval-Augmented Generation',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: 'Ishraq Ahmad | AI Implementation & Automation Specialist',
        publisher: { '@id': `${siteUrl}/#person` },
        inLanguage: 'en',
      },
      {
        '@type': 'ProfilePage',
        '@id': `${siteUrl}/#profilepage`,
        url: `${siteUrl}/`,
        name: 'Ishraq Ahmad | AI Implementation & Automation Specialist',
        mainEntity: { '@id': `${siteUrl}/#person` },
        isPartOf: { '@id': `${siteUrl}/#website` },
      },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(payload)}</script>`;
}

function buildProjectJsonLd(project) {
  const pageUrl = `${siteUrl}/projects/${project.id}/`;
  const payload = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${project.title} | Case Study | Ishraq Ahmad`,
        description: project.shortDesc,
        isPartOf: { '@id': `${siteUrl}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        mainEntity: { '@id': `${pageUrl}#work` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Selected Work',
            item: `${siteUrl}/#projects`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: project.title,
            item: pageUrl,
          },
        ],
      },
      {
        '@type': 'CreativeWork',
        '@id': `${pageUrl}#work`,
        name: project.title,
        description: project.shortDesc,
        author: { '@id': `${siteUrl}/#person` },
        url: pageUrl,
        keywords: project.technologies.join(', '),
      },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(payload)}</script>`;
}

// 1. Pre-render homepage (/)
const homeMarkup = renderRoute(undefined);
const homeHeadExtra = [buildVerificationMeta(), buildHomeJsonLd()].filter(Boolean).join('\n    ');
const homeHtml = templateHtml
  .replace('<!--HEAD_EXTRA-->', homeHeadExtra)
  .replace('<!--SSR_OUTLET-->', homeMarkup);

fs.writeFileSync(path.join(distDir, 'index.html'), homeHtml, 'utf8');

// 2. Pre-render all 16 /projects/<id>/index.html pages
for (const project of PORTFOLIO_PROJECTS) {
  const projectDir = path.join(distDir, 'projects', project.id);
  fs.mkdirSync(projectDir, { recursive: true });

  const projectUrl = `${siteUrl}/projects/${project.id}/`;
  const projectMarkup = renderRoute(project.id);
  const projectTitle = `${project.title} | Case Study | Ishraq Ahmad`;

  let projectHtml = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(projectTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(project.shortDesc)}" />`
    )
    .replace(
      /<link rel="canonical" href="[^"]*" \/>/,
      `<link rel="canonical" href="${projectUrl}" />`
    )
    .replace(
      /<meta property="og:title" content="[^"]*" \/>/,
      `<meta property="og:title" content="${escapeHtml(projectTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtml(project.shortDesc)}" />`
    )
    .replace(
      /<meta property="og:url" content="[^"]*" \/>/,
      `<meta property="og:url" content="${projectUrl}" />`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*" \/>/,
      `<meta name="twitter:title" content="${escapeHtml(projectTitle)}" />`
    )
    .replace('<body>', `<body data-project-id="${escapeHtml(project.id)}">`)
    .replace('<!--HEAD_EXTRA-->', [buildVerificationMeta(), buildProjectJsonLd(project)].filter(Boolean).join('\n    '))
    .replace('<!--SSR_OUTLET-->', projectMarkup);

  fs.writeFileSync(path.join(projectDir, 'index.html'), projectHtml, 'utf8');
}

// 3. Pre-render all 8 /demos/<slug>/index.html pages
function buildDemoJsonLd(demo) {
  const pageUrl = `${siteUrl}/demos/${demo.slug}/`;
  const payload = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${pageUrl}#app`,
        url: pageUrl,
        name: `${demo.title} | Interactive Workbench | Ishraq Ahmad`,
        description: demo.description,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        author: { '@id': `${siteUrl}/#person` },
      },
    ],
  };
  return `<script type="application/ld+json">${JSON.stringify(payload)}</script>`;
}

for (const demo of DEMO_CATALOG) {
  const demoDir = path.join(distDir, 'demos', demo.slug);
  fs.mkdirSync(demoDir, { recursive: true });

  const demoUrl = `${siteUrl}/demos/${demo.slug}/`;
  const demoMarkup = renderRoute(undefined, demo.slug);
  const demoTitle = `${demo.title} | Interactive Workbench | Ishraq Ahmad`;

  const demoHtml = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(demoTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(demo.description)}" />`
    )
    .replace(
      /<link rel="canonical" href="[^"]*" \/>/,
      `<link rel="canonical" href="${demoUrl}" />`
    )
    .replace(
      /<meta property="og:title" content="[^"]*" \/>/,
      `<meta property="og:title" content="${escapeHtml(demoTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtml(demo.description)}" />`
    )
    .replace(
      /<meta property="og:url" content="[^"]*" \/>/,
      `<meta property="og:url" content="${demoUrl}" />`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*" \/>/,
      `<meta name="twitter:title" content="${escapeHtml(demoTitle)}" />`
    )
    .replace(
      '<body>',
      `<body data-demo-slug="${escapeHtml(demo.slug)}" data-project-id="${escapeHtml(demo.projectId)}">`
    )
    .replace(
      '<!--HEAD_EXTRA-->',
      [buildVerificationMeta(), buildDemoJsonLd(demo)].filter(Boolean).join('\n    ')
    )
    .replace('<!--SSR_OUTLET-->', demoMarkup);

  fs.writeFileSync(path.join(demoDir, 'index.html'), demoHtml, 'utf8');
}

// 4. Preserve optional legacy redirect stub (/projects/enterprise-power-platform-suite/)
const legacyStubDir = path.join(distDir, 'projects', 'enterprise-power-platform-suite');
fs.mkdirSync(legacyStubDir, { recursive: true });
fs.writeFileSync(
  path.join(legacyStubDir, 'index.html'),
  `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta http-equiv="refresh" content="0;url=/projects/power-apps-leave-expense-portal/" /><meta name="robots" content="noindex,follow" /><title>Redirecting</title><script>window.location.replace('/projects/power-apps-leave-expense-portal/');</script></head><body><p>Moved to <a href="/projects/power-apps-leave-expense-portal/">Leave &amp; Expense Approval Portal</a>.</p></body></html>`,
  'utf8'
);

// 5. Generate sitemap.xml from authoritative dataset
const sitemapUrls = [
  `${siteUrl}/`,
  ...DEMO_CATALOG.map((d) => `${siteUrl}/demos/${d.slug}/`),
  ...PORTFOLIO_PROJECTS.map((p) => `${siteUrl}/projects/${p.id}/`),
];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls
  .map((url) => `  <url><loc>${url}</loc></url>`)
  .join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

// 6. Generate experimental llms.txt from authoritative dataset
const llmsLines = [
  '# Ishraq Ahmad | AI Implementation & Automation Specialist',
  '',
  '> Business Process Optimisation | AI Enablement | Systems Integration | Independent End-to-End Solution Delivery',
  '',
  `- Portfolio: ${siteUrl}/`,
  `- Resume (PDF): ${siteUrl}/Ishraq_Ahmad_Resume.pdf`,
  '- LinkedIn: https://www.linkedin.com/in/ishraqahmad/',
  '- GitHub: https://github.com/KarlMagus/',
  '- Live Products: https://compelion.com , https://quizentia.com',
  '',
  '## Selected Work & Case Studies (16 Client-Oriented Implementations)',
  ...PORTFOLIO_PROJECTS.map(
    (p) => `- [${p.title}](${siteUrl}/projects/${p.id}/): ${p.summary}`
  ),
  '',
  '## Interactive Solution Demonstrations',
  ...DEMO_CATALOG.map(
    (d) => `- [${d.title}](${siteUrl}/demos/${d.slug}/): ${d.domainSubtitle}`
  ),
  '',
];
fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsLines.join('\n'), 'utf8');

// Clean up temporary .ssr bundle directory
fs.rmSync(path.join(rootDir, '.ssr'), { recursive: true, force: true });

console.log(`Pre-rendered homepage, ${PORTFOLIO_PROJECTS.length} project pages, ${DEMO_CATALOG.length} demo pages, sitemap.xml, and llms.txt into dist/.`);
