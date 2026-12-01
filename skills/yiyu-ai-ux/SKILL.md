---
name: yiyu-ai-ux
description: Implement production-grade AI product UX: flicker-free buffered streaming, non-hijacking smart auto-scroll, phased waiting states, and network-drop recovery.
---

# Yiyu AI UX · AI 产品交互体验工程

Use this skill whenever building AI chat interfaces, streaming generators, async image/video tools, or long-running LLM workflows.

## 1. Flicker-Free Streaming Output
- **Decouple network chunks from DOM commits**: Buffer incoming SSE deltas in a ref and flush on a steady `requestAnimationFrame` / `30ms` cadence instead of re-parsing full Markdown on every 2-token packet.
- **Lock historical turns**: Memoize completed messages so active streaming only re-renders the active assistant turn.
- **Stabilize unclosed fences**: Pre-reserve monospace container height when an opening code fence (```` ``` ````) arrives so buttons below do not jitter.

## 2. Non-Hijacking Smart Scroll
- Track whether the user is near the bottom (`scrollHeight - scrollTop - clientHeight < 80`).
- Auto-scroll **only** when sticky-bottom is active; immediately yield control if the user scrolls upward, and offer a subtle "Jump to bottom" pill.

## 3. Calm Waiting & Resilience
- Replace static spinners after `1.5s` TTFT with phased progress copy (e.g. `理解上下文 → 构思结构 → 精细排版`).
- On `AbortError` or network drop, **never wipe partial output**—preserve generated text and render a non-destructive "Continue from here" retry button.
- On long async jobs (> 15s), update `document.title` when `document.hidden` is true so users browsing another tab know when output is ready.
