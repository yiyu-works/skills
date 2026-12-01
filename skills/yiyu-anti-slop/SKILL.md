---
name: yiyu-anti-slop
description: Strip generic "AI slop" gradients, cramped padding, and competing CTAs from generated web UIs; apply one of 4 curated design palettes with strict whitespace and typographic hierarchy.
---

# Yiyu Anti-Slop · 去 AI 味视觉重构

Use this skill whenever designing or refactoring landing pages, product cards, dashboards, or interactive web apps so the result looks intentionally crafted rather than default AI output.

## 1. Anti-Pattern Blacklist (Strictly Banned)
- **NO** default `indigo-to-purple` / `blue-to-pink` neon gradients on backgrounds or cards.
- **NO** heavy multi-layer glowing `box-shadow` halos (`shadow-[0_0_30px_rgba(168,85,247,...)]`).
- **NO** > 2 accent colors on a single view.
- **NO** cramped card padding (`p-2`, `p-3`) or wall-to-wall prose exceeding `72ch`.
- **NO** multiple competing solid-gradient CTA buttons in the same card or hero.

## 2. Pick Exactly One Design Palette
Choose one before writing CSS:
1. **Warm Graph Paper (Creator Hub)**: `#fcfbf7` page, `#ffffff` cards, `1px solid rgba(24,24,27,0.12)` borders, `#18181b` ink, `#fde68a` warm amber highlight.
2. **Obsidian & Brushed Brass (Dark Editorial)**: `#12110f` page, `#1a1815` surface, `#f2ede4` primary text, `#e2a856` brass & `#e07a53` terracotta accents.
3. **Warm Paper Reader (Long-form)**: `#faf7f2` page, `#ffffff` cards, `1.75` line-height, serif headings paired with clean sans UI controls.
4. **Swiss Minimal Grid (Tools/Utilities)**: `#ffffff` page, `#f4f4f5` elevated panels, sharp `1px` rules, monospace metadata.

## 3. Mandatory Subtraction Pass (Before Finishing)
1. Replace heavy shadows with `1px` hairline borders (`border-zinc-200/80` or `rgba(242,237,228,0.09)`).
2. Upgrade card padding to at least `p-6` (`24px`) and give headings clear scale separation from body copy.
3. Demote all secondary actions to subtle outline or text links; keep **exactly one** primary solid CTA per viewport/card.
4. Ensure muted helper text still passes readable contrast against its background.
