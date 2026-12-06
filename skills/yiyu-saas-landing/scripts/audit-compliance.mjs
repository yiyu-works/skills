#!/usr/bin/env node
/**
 * Payment-processor compliance auditor for Stripe / Creem / Lemon Squeezy review.
 * Supports scanning a local directory of HTML/Blade/TSX/Vue files OR fetching a live URL.
 * Usage: node audit-compliance.mjs <dir-or-url>
 */
import fs from 'node:fs';
import path from 'node:path';

const target = process.argv[2];
if (!target) {
  console.error('Usage: node audit-compliance.mjs <dir-or-url>');
  process.exit(1);
}

const BANNED_AGENCY_TERMS = [
  'hire me',
  'freelance services',
  'custom client work',
  'agency services',
  'book a discovery call',
  'bespoke consulting',
];

async function loadCorpus(input) {
  if (/^https?:\/\//i.test(input)) {
    const res = await fetch(input);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${input}`);
    return [{ name: input, text: await res.text() }];
  }

  const EXTS = new Set(['.html', '.htm', '.tsx', '.jsx', '.vue', '.php']);
  const IGNORE = new Set(['node_modules', '.git', 'dist', 'build', 'vendor']);
  const files = [];

  const walk = (dir) => {
    const stat = fs.statSync(dir);
    if (stat.isFile()) {
      files.push({ name: path.basename(dir), text: fs.readFileSync(dir, 'utf8') });
      return;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORE.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (EXTS.has(path.extname(entry.name))) {
        files.push({ name: path.relative(process.cwd(), full), text: fs.readFileSync(full, 'utf8') });
      }
    }
  };

  walk(path.resolve(input));
  return files;
}

const docs = await loadCorpus(target);
const combined = docs.map((d) => d.text).join('\n');
const lower = combined.toLowerCase();

const checks = [
  {
    name: 'Visible pricing',
    pass: /(\$\d+|¥\d+|€\d+|\bpricing\b)/i.test(combined),
    hint: 'Include clear pricing ($XX / ¥XX) and deliverables.',
  },
  {
    name: 'Terms of Service reference',
    pass: /terms(\s+of\s+service)?/i.test(combined),
    hint: 'Add accessible Terms of Service link/page in the footer.',
  },
  {
    name: 'Privacy Policy reference',
    pass: /privacy(\s+policy)?/i.test(combined),
    hint: 'Add accessible Privacy Policy link/page in the footer.',
  },
  {
    name: 'Refund Policy reference',
    pass: /refund(\s+policy)?/i.test(combined),
    hint: 'State clear refund rules or link to /refund.',
  },
  {
    name: 'Support email address',
    pass: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(combined),
    hint: 'Show a visible support email matching your Stripe/Creem dashboard.',
  },
];

const bannedHits = BANNED_AGENCY_TERMS.filter((term) => lower.includes(term));

let failed = false;
for (const c of checks) {
  console.log(`${c.pass ? 'PASS' : 'FAIL'}: ${c.name}${c.pass ? '' : ' — ' + c.hint}`);
  if (!c.pass) failed = true;
}

if (bannedHits.length > 0) {
  console.log(`FAIL: Agency/consulting terms found (${bannedHits.join(', ')}) — remove from SaaS product domain.`);
  failed = true;
} else {
  console.log('PASS: No banned agency/consulting keywords detected.');
}

process.exit(failed ? 1 : 0);
