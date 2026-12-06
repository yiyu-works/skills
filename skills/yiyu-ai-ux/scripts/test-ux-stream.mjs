#!/usr/bin/env node
/**
 * Unit/smoke test for yiyu-ai-ux resilient-stream controller.
 * Usage: node test-ux-stream.mjs
 */
import assert from 'node:assert/strict';
import { createStreamController, isNearBottom, waitPhaseLabel } from '../templates/resilient-stream.js';

// 1. Smart scroll threshold (< 80px)
assert.equal(isNearBottom({ scrollHeight: 1000, scrollTop: 550, clientHeight: 400 }), true);
assert.equal(isNearBottom({ scrollHeight: 1000, scrollTop: 400, clientHeight: 400 }), false);

// 2. Phased waiting copy (> 1.5s TTFT)
assert.equal(waitPhaseLabel(400), '');
assert.ok(waitPhaseLabel(2000).length > 0);
assert.ok(waitPhaseLabel(13000).length > 0);

// 3. Buffered SSE streaming + non-destructive abort preservation
const originalFetch = globalThis.fetch;
let flushes = 0;

globalThis.fetch = async () => ({
  ok: true,
  status: 200,
  body: new ReadableStream({
    async start(controller) {
      controller.enqueue(new TextEncoder().encode('Hello '));
      await new Promise((r) => setTimeout(r, 40));
      controller.enqueue(new TextEncoder().encode('World!'));
      controller.close();
    },
  }),
});

const stream = createStreamController({
  flushIntervalMs: 15,
  onFlush: () => {
    flushes += 1;
  },
});

const finalText = await stream.start('http://localhost/mock-stream');
assert.equal(finalText, 'Hello World!');
assert.ok(flushes >= 1, 'Expected at least one buffered flush');

// 4. Error/Abort preserves partial output instead of wiping it
globalThis.fetch = async () => ({
  ok: true,
  status: 200,
  body: new ReadableStream({
    async start(controller) {
      controller.enqueue(new TextEncoder().encode('Partial content '));
      await new Promise((r) => setTimeout(r, 20));
      controller.error(new Error('Network dropped'));
    },
  }),
});

let capturedError = null;
const resumeStream = createStreamController({
  flushIntervalMs: 10,
  onError: (err) => {
    capturedError = err;
  },
});

const partial = await resumeStream.start('http://localhost/mock-drop');
assert.equal(partial, 'Partial content ');
assert.ok(capturedError instanceof Error);

globalThis.fetch = originalFetch;
console.log('PASS: yiyu-ai-ux resilient-stream checks passed (4 assertions).');
