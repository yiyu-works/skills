#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { loadPlaywright } from './_runtime.mjs';

function parseArgs(argv) {
  const args = argv.slice(2);
  let url = '';
  let viewport = { width: 1280, height: 800 };
  let outFile = '';

  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--viewport' && args[i + 1]) {
      const [w, h] = args[++i].toLowerCase().split('x').map(Number);
      if (w > 0 && h > 0) viewport = { width: w, height: h };
    } else if (a === '--out' && args[i + 1]) {
      outFile = args[++i];
    } else if (!a.startsWith('-')) {
      url = a;
    }
  }

  if (!url) {
    console.error('Usage: node scripts/inspect-page.mjs <url> [--viewport 1280x800] [--out inspect.json]');
    process.exit(1);
  }
  return { url, viewport, outFile };
}

async function main() {
  const { url, viewport, outFile } = parseArgs(process.argv);
  const { chromium } = loadPlaywright();

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport });
    await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.evaluate(() => document.fonts?.ready);

    const data = await page.evaluate((vpHeight) => {
      const normalize = (s) => (s || '').replace(/\s+/g, ' ').trim();
      const nodes = Array.from(
        document.querySelectorAll('button, a, [role="button"], input, h1, h2, article')
      );

      const seen = new Set();
      const elements = [];

      for (const el of nodes) {
        const rect = el.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8) continue;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
          continue;
        }

        const tag = el.tagName.toLowerCase();
        let text = normalize(el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '');
        if (tag === 'article' && text.length > 90) {
          const heading = el.querySelector('h1,h2,h3');
          text = heading ? normalize(heading.innerText) : `${text.slice(0, 72)}...`;
        } else if (text.length > 80) {
          text = `${text.slice(0, 77)}...`;
        }

        let selector = '';
        if (el.id) {
          selector = `#${CSS.escape(el.id)}`;
        } else if (text && (tag === 'button' || tag === 'a' || el.getAttribute('role') === 'button')) {
          selector = `text=${text}`;
        } else if (tag === 'h1' || tag === 'h2') {
          selector = `${tag}:has-text("${text.slice(0, 32).replace(/"/g, '\\"')}")`;
        } else {
          selector = tag;
        }

        const key = `${tag}|${Math.round(rect.top + window.scrollY)}|${text.slice(0, 30)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        elements.push({
          tag,
          text,
          selector,
          aboveFold: rect.top >= 0 && rect.bottom <= vpHeight,
          box: {
            x: Math.round(rect.left),
            y: Math.round(rect.top + window.scrollY),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          },
        });
      }

      return {
        title: document.title,
        url: window.location.href,
        scrollHeight: document.documentElement.scrollHeight,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        elements: elements.slice(0, 60),
      };
    }, viewport.height);

    const json = JSON.stringify(data, null, 2);
    if (outFile) {
      fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
      fs.writeFileSync(path.resolve(outFile), json, 'utf8');
    }
    console.log(json);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
