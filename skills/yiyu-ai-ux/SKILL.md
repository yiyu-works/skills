---
name: yiyu-ai-ux
description: Production-grade AI product UX engineering pack: includes a framework-agnostic buffered SSE stream controller, a React/TS hook, smart-scroll helpers, and runnable unit tests.
---

# Yiyu AI UX · AI 产品交互体验工程包

Use this skill whenever building AI chat interfaces, streaming generators, async image/video tools, or long-running LLM workflows.

## Engineering Pack Contents
- [`templates/resilient-stream.js`](templates/resilient-stream.js): Framework-agnostic ES module (`createStreamController`, `isNearBottom`, `waitPhaseLabel`) with 30ms buffered DOM commits, non-hijacking smart-scroll (`< 80px`), phased waiting labels (`> 1.5s`), non-destructive abort preservation, and hidden-tab title notification.
- [`templates/useResilientStream.ts`](templates/useResilientStream.ts): Drop-in React/TypeScript hook with `start()`, `resume()`, `abort()`, and `handleScroll`.
- [`scripts/test-ux-stream.mjs`](scripts/test-ux-stream.mjs): Runnable Node test suite verifying buffering, smart-scroll thresholds, and partial-output preservation on network drops.

## Run Verification

```bash
node skills/yiyu-ai-ux/scripts/test-ux-stream.mjs
```
