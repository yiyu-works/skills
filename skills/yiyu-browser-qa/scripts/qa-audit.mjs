#!/usr/bin/env node
/**
 * Dual-viewport Playwright QA Auditor (Desktop 1280x800 + Mobile 390x844).
 * Checks HTTP status (<400), console/page errors, broken images, and horizontal overflow.
 * Usage: node qa-audit.mjs <url> [<url2>...] [--out ./qa-report]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadPlaywright() {
  const candidates = [
    process.cwd(),
    __dirname,
    path.resolve(__dirname, '..'),
    path.resolve(__dirname, '..', '..'),
    path.resolve(__dirname, '..', '..', '..'),
    path.resolve(__dirname, '..', '..', '..', '..'),
    path.resolve(__dirname, '..', '..', '..', '..', 'yiyu-ui'),
  ];

  for (const dir of candidates) {
    for (const pkg of [path.join(dir, 'package.json'), path.join(dir, 'node_modules', 'playwright', 'package.json')]) {
      try {
        if (!fs.existsSync(pkg)) continue;
        const req = createRequire(pkg);
        const pw = req('playwright');
        if (pw?.chromium) return pw;
      } catch {
        // continue probing
      }
    }
  }

  throw new Error('Playwright not found. Install with: npm install -D playwright && npx playwright install chromium');
}

const rawArgs = process.argv.slice(2);
if (rawArgs.includes('--help') || rawArgs.includes('-h') || rawArgs.length === 0) {
  console.log('Usage: node qa-audit.mjs <url> [<url2>...] [--out ./qa-report]');
  process.exit(rawArgs.length === 0 ? 1 : 0);
}

let outDir = './qa-report';
const urls = [];
for (let i = 0; i < rawArgs.length; i++) {
  if (rawArgs[i] === '--out' && rawArgs[i + 1]) {
    outDir = rawArgs[++i];
  } else if (/^https?:\/\//i.test(rawArgs[i])) {
    urls.push(rawArgs[i]);
  }
}

if (urls.length === 0) {
  console.error('Error: provide at least one http(s):// URL.');
  process.exit(1);
}

const { chromium } = loadPlaywright();
fs.mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];

const browser = await chromium.launch({ headless: true });
const report = [];
let hasFailure = false;

try {
  for (const [idx, url] of urls.entries()) {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      const consoleErrors = [];
      const failedRequests = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) {
          failedRequests.push({ status: res.status(), url: res.url() });
        }
      });

      const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      const status = response?.status() ?? 0;

      const metrics = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        const brokenImages = imgs
          .filter((img) => {
            const style = window.getComputedStyle(img);
            return style.display !== 'none' && style.visibility !== 'hidden' && (!img.complete || img.naturalWidth === 0);
          })
          .map((img) => img.getAttribute('src') || '(no src)');

        const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        return { totalImages: imgs.length, brokenImages, overflowPx };
      });

      const shotPath = path.join(outDir, `page-${idx + 1}-${vp.name}.png`);
      await page.screenshot({ path: shotPath, fullPage: true });
      await context.close();

      const passed =
        status >= 200 &&
        status < 400 &&
        consoleErrors.length === 0 &&
        failedRequests.length === 0 &&
        metrics.brokenImages.length === 0 &&
        metrics.overflowPx === 0;

      if (!passed) hasFailure = true;

      report.push({
        url,
        viewport: `${vp.width}x${vp.height}`,
        status,
        passed,
        consoleErrors,
        failedRequests,
        brokenImages: metrics.brokenImages,
        overflowPx: metrics.overflowPx,
        screenshot: shotPath,
      });
    }
  }
} finally {
  await browser.close();
}

const reportPath = path.join(outDir, 'qa-report.json');
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(hasFailure ? 1 : 0);
