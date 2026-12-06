---
name: yiyu-anti-slop
description: Strip generic "AI slop" gradients, cramped padding, and competing CTAs from generated web UIs; includes 4 curated CSS token themes, a clean editorial landing template, and an automated slop-detector script.
---

# Yiyu Anti-Slop · 去 AI 味视觉重构工程包

Use this skill whenever designing or refactoring landing pages, product cards, dashboards, or interactive web apps so the result looks intentionally crafted rather than default AI output.

## Engineering Pack Contents
- [`templates/tokens.css`](templates/tokens.css): Ready-to-import CSS variables for all 4 curated palettes (`editorial-paper`, `obsidian-brass`, `warm-reader`, `swiss-grid`) plus `.yiyu-card` and CTA primitives.
- [`templates/landing-editorial.html`](templates/landing-editorial.html): Complete, standalone, responsive SaaS landing template built on `editorial-paper`.
- [`scripts/audit-slop.mjs`](scripts/audit-slop.mjs): Automated static scanner that catches AI-slop gradients, neon glow shadows, cramped card padding, and overly wide prose blocks.

## 1. Anti-Pattern Blacklist (Strictly Banned)
- **NO** default `indigo-to-purple` / `blue-to-pink` neon gradients on backgrounds or cards.
- **NO** heavy multi-layer glowing `box-shadow` halos (`shadow-[0_0_30px_rgba(168,85,247,...)]`).
- **NO** > 2 accent colors on a single view.
- **NO** cramped card padding (`p-2`, `p-3`) or wall-to-wall prose exceeding `72ch`.
- **NO** multiple competing solid-gradient CTA buttons in the same card or hero.

## 2. Automated Audit Command

Run the detector on your frontend source folder before shipping:

```bash
node skills/yiyu-anti-slop/scripts/audit-slop.mjs ./src
# Fail on warnings too:
node skills/yiyu-anti-slop/scripts/audit-slop.mjs ./src --strict
```

## 3. Mandatory Subtraction Pass (Before Finishing)
1. Import [`templates/tokens.css`](templates/tokens.css) and lock one `data-theme` attribute on `<html>`.
2. Replace heavy shadows with `1px` hairline borders (`var(--border)`).
3. Demote secondary actions to `.yiyu-btn-ghost`; keep **exactly one** `.yiyu-btn-primary` per viewport/card.
