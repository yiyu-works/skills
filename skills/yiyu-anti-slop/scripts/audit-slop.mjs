#!/usr/bin/env node
/**
 * Zero-dependency AI-slop visual detector.
 * Scans CSS, HTML, TSX, JSX, Vue, and Blade files for common generic AI UI anti-patterns.
 * Usage: node audit-slop.mjs <target-dir-or-file> [--strict]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const target = args.find((a) => !a.startsWith('--'));

if (!target) {
  console.error('Usage: node audit-slop.mjs <target-dir-or-file> [--strict]');
  process.exit(1);
}

const EXTENSIONS = new Set(['.css', '.scss', '.html', '.tsx', '.jsx', '.vue', '.php']);
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'vendor', '.next']);

const RULES = [
  {
    id: 'slop-gradient',
    severity: 'error',
    regex: /from-(indigo|violet|purple|blue)-(400|500|600)\s+to-(purple|pink|fuchsia|violet)-(400|500|600)|linear-gradient\([^)]*(#6366f1|#4f46e5|#8b5cf6)[^)]*(#a855f7|#ec4899|#7c3aed)/i,
    message: 'Default indigo/purple/pink AI-slop gradient detected. Use 1px hairline borders or warm neutral surfaces.',
  },
  {
    id: 'neon-glow',
    severity: 'error',
    regex: /shadow-\[0_0_\d+px_rgba\(|box-shadow:\s*0\s+0\s+(2\d|3\d|[4-9]\d)px\s+rgba\(/i,
    message: 'Heavy neon box-shadow halo detected. Replace with subtle 1px hairline border.',
  },
  {
    id: 'cramped-padding',
    severity: 'warn',
    regex: /class(Name)?="[^"]*\b(card|panel|tile)\b[^"]*\bp-[123]\b/i,
    message: 'Cramped card padding (p-1/p-2/p-3). Upgrade card padding to at least p-6 (24px).',
  },
  {
    id: 'wall-of-text',
    severity: 'warn',
    regex: /max-w-(4xl|5xl|6xl|7xl|full)[^>]*>[^<]{220,}/,
    message: 'Wide prose container (>72ch equivalent). Constrain long-form copy to max-w-prose / 68ch.',
  },
];

function collectFiles(entry, out = []) {
  const stat = fs.statSync(entry);
  if (stat.isFile()) {
    out.push(entry);
    return out;
  }
  for (const item of fs.readdirSync(entry, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(item.name)) continue;
    const full = path.join(entry, item.name);
    if (item.isDirectory()) collectFiles(full, out);
    else if (EXTENSIONS.has(path.extname(item.name))) out.push(full);
  }
  return out;
}

const files = collectFiles(path.resolve(target));
const findings = [];

for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    for (const rule of RULES) {
      if (rule.regex.test(line)) {
        findings.push({
          file: path.relative(process.cwd(), file),
          line: idx + 1,
          rule: rule.id,
          severity: rule.severity,
          message: rule.message,
        });
      }
    }
  });
}

if (findings.length === 0) {
  console.log(`PASS: Scanned ${files.length} file(s); 0 AI-slop anti-patterns detected.`);
  process.exit(0);
}

for (const f of findings) {
  console.log(`[${f.severity.toUpperCase()}] ${f.file}:${f.line} (${f.rule}) — ${f.message}`);
}

const hasErrors = findings.some((f) => f.severity === 'error');
if (hasErrors || strict) {
  process.exit(1);
}
