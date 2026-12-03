#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = {
    config: '',
    outDir: '',
    formats: '16:9,9:16,gif',
    fps: '30',
    style: '',
    bgm: '',
    voiceover: '',
    skipPosters: false,
    skipCinema: false,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--out-dir') args.outDir = argv[++i];
    else if (a === '--formats') args.formats = argv[++i];
    else if (a === '--fps') args.fps = argv[++i];
    else if (a === '--style') args.style = argv[++i];
    else if (a === '--bgm') args.bgm = argv[++i];
    else if (a === '--voiceover') args.voiceover = argv[++i];
    else if (a === '--skip-posters') args.skipPosters = true;
    else if (a === '--skip-cinema') args.skipCinema = true;
    else if (!args.config) args.config = a;
  }
  if (!args.config || !args.outDir) {
    console.error('Usage: node render-all.mjs <launch.json> --out-dir <dir> [--formats 16:9,9:16,gif] [--style <id>]');
    process.exit(1);
  }
  return args;
}

function runNode(scriptName, scriptArgs) {
  const out = execFileSync(process.execPath, [path.join(__dirname, scriptName), ...scriptArgs], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(out);
}

function main() {
  const args = parseArgs(process.argv);
  const configPath = path.resolve(args.config);
  const launch = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const outDir = path.resolve(args.outDir);
  const name = launch.name || 'launch-studio';
  fs.mkdirSync(outDir, { recursive: true });

  const summary = {
    name,
    style: args.style || launch.style || 'editorial-paper',
    captures: null,
    cinema: null,
    posters: null,
    contactSheets: [],
  };

  summary.captures = runNode('capture-assets.mjs', [configPath, '--out-dir', outDir]);

  if (!args.skipCinema) {
    const cinemaArgs = [
      configPath,
      '--out-dir',
      outDir,
      '--formats',
      args.formats,
      '--fps',
      args.fps,
    ];
    if (args.style) cinemaArgs.push('--style', args.style);
    if (args.bgm) cinemaArgs.push('--bgm', args.bgm);
    if (args.voiceover) cinemaArgs.push('--voiceover', args.voiceover);
    summary.cinema = runNode('render-cinema.mjs', cinemaArgs);

    for (const key of ['16:9', '9:16']) {
      const mp4 = summary.cinema?.outputs?.[key]?.path;
      if (mp4 && fs.existsSync(mp4)) {
        const outSheet = path.join(outDir, `contact-${key.replace(':', 'x')}.png`);
        const sheet = runNode('check-frames.mjs', [mp4, '--out', outSheet]);
        summary.contactSheets.push(sheet);
      }
    }
  }

  if (!args.skipPosters) {
    const posterArgs = [configPath, '--out-dir', outDir];
    if (args.style) posterArgs.push('--style', args.style);
    summary.posters = runNode('render-posters.mjs', posterArgs);
  }

  console.log(JSON.stringify(summary, null, 2));
}

main();
