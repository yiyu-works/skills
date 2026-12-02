#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { probeVideo, resolveFfmpeg, runExec } from './_runtime.mjs';

function parseArgs(argv) {
  const args = argv.slice(2);
  let videoPath = '';
  let outFile = '';

  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--out' && args[i + 1]) {
      outFile = args[++i];
    } else if (!a.startsWith('-')) {
      videoPath = a;
    }
  }

  if (!videoPath) {
    console.error('Usage: node scripts/check-frames.mjs <video.mp4> [--out contact-sheet.png]');
    process.exit(1);
  }
  return { videoPath, outFile };
}

function main() {
  const { videoPath, outFile } = parseArgs(process.argv);
  const absVideo = path.resolve(videoPath);
  if (!fs.existsSync(absVideo)) {
    throw new Error(`Video not found: ${absVideo}`);
  }

  const defaultOut = path.join(
    path.dirname(absVideo),
    `${path.basename(absVideo, path.extname(absVideo))}-contact-sheet.png`
  );
  const absOut = path.resolve(outFile || defaultOut);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });

  const { ffmpeg } = resolveFfmpeg();
  const meta = probeVideo(absVideo);
  const duration = meta.durationSec;
  if (!duration || duration <= 0) {
    throw new Error(`Invalid video duration reported: ${duration}`);
  }

  const percents = [0.12, 0.38, 0.66, 0.92];
  const timestamps = percents.map((p) => Number((duration * p).toFixed(2)));
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yiyu-qa-'));

  try {
    const frameFiles = [];
    for (let i = 0; i < timestamps.length; i += 1) {
      const f = path.join(tempDir, `frame-${i}.png`);
      runExec(ffmpeg, [
        '-y',
        '-ss',
        String(timestamps[i]),
        '-i',
        absVideo,
        '-frames:v',
        '1',
        '-vf',
        'scale=640:-1:flags=lanczos',
        f,
      ]);
      frameFiles.push(f);
    }

    runExec(ffmpeg, [
      '-y',
      '-i',
      frameFiles[0],
      '-i',
      frameFiles[1],
      '-i',
      frameFiles[2],
      '-i',
      frameFiles[3],
      '-filter_complex',
      '[0:v][1:v][2:v][3:v]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0:fill=#18181B[grid]',
      '-map',
      '[grid]',
      absOut,
    ]);

    console.log(
      JSON.stringify(
        {
          video: absVideo,
          contactSheet: absOut,
          width: meta.width,
          height: meta.height,
          durationSec: meta.durationSec,
          bitrateKbps: meta.bitrateKbps,
          sampledAtSec: timestamps,
        },
        null,
        2
      )
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
