#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const SR = 48000;

function parseArgs(argv) {
  const args = { duration: 17.6, cues: '[]', mood: 'editorial', out: '' };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--duration') args.duration = Number(argv[++i]);
    else if (a === '--cues') args.cues = argv[++i];
    else if (a === '--mood') args.mood = argv[++i];
    else if (a === '--out') args.out = argv[++i];
  }
  if (!args.out) {
    console.error('Usage: node synth-audio.mjs --duration <sec> --cues <json|file> --mood <editorial|keynote|upbeat> --out <wav>');
    process.exit(1);
  }
  return args;
}

function createRng(seed = 20261203) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function addStereoSample(left, right, idx, valL, valR) {
  if (idx < 0 || idx >= left.length) return;
  left[idx] += valL;
  right[idx] += valR;
}

function mixBellNote(left, right, startSec, freq, durSec, amp, pan = 0) {
  const start = Math.round(startSec * SR);
  const n = Math.round(durSec * SR);
  const gL = Math.cos(((pan + 1) * Math.PI) / 4) * amp;
  const gR = Math.sin(((pan + 1) * Math.PI) / 4) * amp;
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    const attack = Math.min(1, t / 0.025);
    const decay = Math.exp(-t * 2.2);
    const env = attack * decay;
    // Warm Rhodes-like tone: fundamental + subtle 2nd & 3rd partials
    const sig =
      Math.sin(2 * Math.PI * freq * t) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.2 * Math.exp(-t * 4.5) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.08 * Math.exp(-t * 7.5);
    addStereoSample(left, right, start + i, sig * env * gL, sig * env * gR);
  }
}

function mixPulseTick(left, right, startSec, amp = 0.045) {
  const start = Math.round(startSec * SR);
  const n = Math.round(0.06 * SR);
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    const sig = Math.sin(2 * Math.PI * (90 - 45 * (t / 0.06)) * t) * Math.exp(-t * 68);
    addStereoSample(left, right, start + i, sig * amp, sig * amp);
  }
}

function mixMusicalBed(left, right, durationSec, mood) {
  // Warm major9 / pentatonic chords tailored per craft mood
  const progressions = {
    editorial: [
      [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
      [220.0, 261.63, 329.63, 392.0, 493.88],  // Am9
      [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
      [196.0, 246.94, 293.66, 392.0, 440.0],   // G6
    ],
    keynote: [
      [146.83, 220.0, 261.63, 329.63, 440.0],  // Dm9
      [174.61, 261.63, 329.63, 392.0, 523.25], // Fmaj9
      [130.81, 196.0, 246.94, 293.66, 392.0],  // Cmaj9 low
      [196.0, 293.66, 349.23, 440.0, 523.25],  // G11
    ],
    upbeat: [
      [293.66, 369.99, 440.0, 554.37, 659.25], // Dmaj9
      [246.94, 293.66, 369.99, 440.0, 587.33], // Bm7
      [196.0, 246.94, 293.66, 369.99, 440.0],  // Gmaj9
      [220.0, 277.18, 329.63, 440.0, 493.88],  // Aadd9
    ],
  };

  const chords = progressions[mood] || progressions.editorial;
  const barDur = 2.4;
  let chordIdx = 0;

  for (let barStart = 0; barStart < durationSec - 0.3; barStart += barDur) {
    const chord = chords[chordIdx % chords.length];
    chordIdx += 1;

    // Arpeggiated warm chord pad
    chord.forEach((freq, idx) => {
      const pan = -0.35 + (idx / Math.max(1, chord.length - 1)) * 0.7;
      mixBellNote(left, right, barStart + idx * 0.11, freq, 2.5, idx === 0 ? 0.1 : 0.055, pan);
    });

    // Gentle mid-bar melody sparkle
    const highFreq = chord[chord.length - 1];
    if (barStart + 1.2 < durationSec - 0.5) {
      mixBellNote(left, right, barStart + 1.2, highFreq, 1.3, 0.045, 0.25);
    }

    // Subtle organic pulse on beats
    for (let b = 0; b < 4; b += 1) {
      const beatSec = barStart + b * (barDur / 4);
      if (beatSec < durationSec - 0.4) {
        mixPulseTick(left, right, beatSec, b === 0 ? 0.055 : 0.032);
      }
    }
  }
}

function mixFoleyCue(left, right, cue, rng) {
  const t0 = Number(cue.at || 0);
  const start = Math.round(t0 * SR);
  const type = cue.type || 'click';
  const pan = Number(cue.pan || 0);
  const gL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = Math.sin(((pan + 1) * Math.PI) / 4);

  if (type === 'whoosh') {
    const dur = 0.36;
    const n = Math.round(dur * SR);
    let lp = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const white = rng() * 2 - 1;
      // Smooth low-pass sweep up then down
      const alpha = 0.02 + 0.14 * Math.sin(u * Math.PI);
      lp += alpha * (white - lp);
      const env = Math.sin(u * Math.PI) ** 1.6 * 0.26;
      const sweepPan = -0.45 + 0.9 * u;
      const sL = Math.cos(((sweepPan + 1) * Math.PI) / 4) * lp * env;
      const sR = Math.sin(((sweepPan + 1) * Math.PI) / 4) * lp * env;
      addStereoSample(left, right, start + i, sL, sR);
    }
    return;
  }

  if (type === 'pop') {
    const dur = 0.12;
    const n = Math.round(dur * SR);
    let phase = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const freq = 340 + 460 * (1 - Math.exp(-t * 32));
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * 28) * 0.16;
      const s = Math.sin(phase) * env;
      addStereoSample(left, right, start + i, s * gL, s * gR);
    }
    return;
  }

  if (type === 'click') {
    const dur = 0.09;
    const n = Math.round(dur * SR);
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const tick =
        (Math.sin(2 * Math.PI * 1250 * t) * 0.55 + Math.sin(2 * Math.PI * 2400 * t) * 0.25) *
        Math.exp(-t * 78);
      const thump = Math.sin(2 * Math.PI * 140 * t) * Math.exp(-t * 32) * 0.45;
      const s = (tick + thump) * 0.24;
      addStereoSample(left, right, start + i, s * gL, s * gR);
    }
    return;
  }

  if (type === 'type') {
    const count = Number(cue.count || 6);
    const stepSec = Number(cue.stepSec || 0.09);
    for (let k = 0; k < count; k += 1) {
      const kStart = start + Math.round(k * stepSec * SR);
      const pitch = 1550 + (k % 3) * 210;
      const n = Math.round(0.032 * SR);
      for (let i = 0; i < n; i += 1) {
        const t = i / SR;
        const s = Math.sin(2 * Math.PI * pitch * t) * Math.exp(-t * 140) * 0.13;
        addStereoSample(left, right, kStart + i, s * gL, s * gR);
      }
    }
    return;
  }

  if (type === 'chime') {
    mixBellNote(left, right, t0, 523.25, 1.8, 0.12, -0.2);
    mixBellNote(left, right, t0 + 0.07, 659.25, 1.8, 0.11, 0.0);
    mixBellNote(left, right, t0 + 0.14, 783.99, 1.8, 0.11, 0.25);
  }
}

function writeStereoWav(outPath, left, right) {
  const numSamples = left.length;
  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20); // Linear PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / SR;
    const total = numSamples / SR;
    const fadeIn = Math.min(1, t / 0.35);
    const fadeOut = Math.min(1, Math.max(0, (total - t) / 1.1));
    const masterEnv = fadeIn * fadeOut;

    const sL = Math.tanh(left[i] * masterEnv * 1.18);
    const sR = Math.tanh(right[i] * masterEnv * 1.18);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sL)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sR)) * 32767), 44 + i * 4 + 2);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
}

function main() {
  const args = parseArgs(process.argv);
  const cues = fs.existsSync(args.cues)
    ? JSON.parse(fs.readFileSync(args.cues, 'utf8'))
    : JSON.parse(args.cues);

  const totalSamples = Math.max(SR, Math.round(args.duration * SR));
  const left = new Float64Array(totalSamples);
  const right = new Float64Array(totalSamples);
  const rng = createRng();

  mixMusicalBed(left, right, args.duration, args.mood);
  for (const cue of cues) {
    mixFoleyCue(left, right, cue, rng);
  }

  const outPath = path.resolve(args.out);
  writeStereoWav(outPath, left, right);
  console.log(JSON.stringify({ wav: outPath, durationSec: args.duration, cues: cues.length, mood: args.mood }));
}

main();
