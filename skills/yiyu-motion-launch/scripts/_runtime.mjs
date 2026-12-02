import { createRequire } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Resolve `playwright` across cwd, skill directory parents, sibling workspace repos,
 * and NODE_PATH using `createRequire` so ESM execution works cleanly without brittle global installs.
 */
export function loadPlaywright() {
  const candidates = [];

  const pushPackageCandidates = (dir) => {
    if (!dir) return;
    candidates.push(path.join(dir, 'package.json'));
    candidates.push(path.join(dir, 'node_modules', 'playwright', 'package.json'));
  };

  pushPackageCandidates(process.cwd());
  pushPackageCandidates(__dirname);
  pushPackageCandidates(path.resolve(__dirname, '..'));
  pushPackageCandidates(path.resolve(__dirname, '..', '..'));
  pushPackageCandidates(path.resolve(__dirname, '..', '..', '..'));
  pushPackageCandidates(path.resolve(__dirname, '..', '..', '..', '..'));
  pushPackageCandidates(path.resolve(__dirname, '..', '..', '..', '..', 'yiyu-ui'));

  if (process.env.NODE_PATH) {
    for (const p of process.env.NODE_PATH.split(path.delimiter)) {
      if (p) pushPackageCandidates(p);
    }
  }

  for (const pkgPath of candidates) {
    try {
      if (!fs.existsSync(pkgPath)) continue;
      const req = createRequire(pkgPath);
      const pw = req('playwright');
      if (pw?.chromium) {
        return pw;
      }
    } catch {
      // Keep probing candidate paths
    }
  }

  try {
    const req = createRequire(import.meta.url);
    const pw = req('playwright');
    if (pw?.chromium) return pw;
  } catch {
    // Fall through to helpful error
  }

  throw new Error(
    [
      'Playwright was not found in cwd, parent directories, or sibling workspaces.',
      '请先安装 Playwright 与 Chromium：',
      '  npm install -D playwright && npx playwright install chromium',
    ].join('\n')
  );
}

/**
 * Locate ffmpeg and ffprobe binaries from PATH or common macOS/Linux user locations.
 */
export function resolveFfmpeg() {
  const home = os.homedir();
  const extraDirs = [
    path.join(home, '.local', 'bin'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/usr/bin',
  ];

  const findBin = (name) => {
    try {
      const out = execFileSync('which', [name], { encoding: 'utf8' }).trim();
      if (out && fs.existsSync(out)) return out;
    } catch {
      // Probe common paths directly
    }
    for (const dir of extraDirs) {
      const candidate = path.join(dir, name);
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  };

  const ffmpeg = findBin('ffmpeg');
  const ffprobe = findBin('ffprobe');

  if (!ffmpeg) {
    throw new Error(
      [
        'Missing required binary (ffmpeg).',
        '请确保系统已安装 FFmpeg 6+（macOS 可通过 brew install ffmpeg 或放在 ~/.local/bin）。',
      ].join('\n')
    );
  }

  return { ffmpeg, ffprobe };
}

/**
 * Probe video metadata (durationSec, width, height, bitrateKbps) using ffprobe if available,
 * otherwise cleanly falling back to parsing `ffmpeg -hide_banner -i <file>`.
 */
export function probeVideo(videoPath) {
  const { ffmpeg, ffprobe } = resolveFfmpeg();
  if (ffprobe) {
    const out = runExec(ffprobe, [
      '-v',
      'error',
      '-print_format',
      'json',
      '-show_format',
      '-show_streams',
      videoPath,
    ]).stdout;
    const meta = JSON.parse(out);
    const vStream = (meta.streams || []).find((s) => s.codec_type === 'video') || {};
    return {
      width: Number(vStream.width || 0),
      height: Number(vStream.height || 0),
      durationSec: Number(Number(meta.format?.duration || 0).toFixed(2)),
      bitrateKbps: Math.round(Number(meta.format?.bit_rate || 0) / 1000),
    };
  }

  // Note: `ffmpeg -i <file>` exits 1 with stream info printed to stderr (expected)
  const res = spawnSync(ffmpeg, ['-hide_banner', '-i', videoPath], { encoding: 'utf8' });
  const text = `${res.stderr || ''}\n${res.stdout || ''}`;

  let durationSec = 0;
  const durMatch = text.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (durMatch) {
    durationSec =
      Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3]);
  }

  let bitrateKbps = 0;
  const brMatch = text.match(/bitrate:\s*(\d+)\s*kb\/s/);
  if (brMatch) bitrateKbps = Number(brMatch[1]);

  let width = 0;
  let height = 0;
  const videoLine = text.split('\n').find((l) => l.includes('Video:')) || text;
  const dimMatch = videoLine.match(/,\s*(\d{3,5})x(\d{3,5})(?:[\s,\[])/);
  if (dimMatch) {
    width = Number(dimMatch[1]);
    height = Number(dimMatch[2]);
  }

  return {
    width,
    height,
    durationSec: Number(durationSec.toFixed(2)),
    bitrateKbps,
  };
}

/**
 * Execute a binary cleanly via spawnSync and surface readable stderr on failure.
 */
export function runExec(bin, args, opts = {}) {
  const res = spawnSync(bin, args, {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    ...opts,
  });

  if (res.error) {
    throw new Error(`Failed to execute ${bin}: ${res.error.message}`);
  }
  if (res.status !== 0) {
    const errText = (res.stderr || res.stdout || '').trim();
    throw new Error(`${path.basename(bin)} exited with code ${res.status}:\n${errText}`);
  }
  return res;
}
