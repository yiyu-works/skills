---
name: yiyu-cover-craft
description: Generate cohesive, text-free 3D/editorial cover images with left-side negative space, CSS scrim typography overlays, and an automated Python web optimizer script (resize <=1200px, <120KB, chmod 644).
---

# Yiyu Cover Craft · 系列精装封面工程包

Use this skill when creating book covers, article thumbnails, or product showcase visuals across a multi-item grid.

## Engineering Pack Contents
- [`scripts/optimize-covers.py`](scripts/optimize-covers.py): Batch-resizes images to `<=1200px` width, compresses to WebP/JPG under `120KB`, and enforces `chmod 644` so Nginx never returns `403`.
- [`templates/cover-card.html`](templates/cover-card.html): HTML/CSS cover card with right-aligned artwork, left-side dark scrim gradient, and crisp editable HTML typography overlays.

## 1. Strict Text-Free Image Rule
- **NEVER** ask image models to render titles, chapter numbers, or badges inside the image (`NO text, NO letters, NO numbers, NO watermarks`).
- Render all titles, indices, and `PRO`/`NEW` pills in frontend HTML/CSS using [`templates/cover-card.html`](templates/cover-card.html).

## 2. Batch Optimize & Fix Permissions

```bash
python3 skills/yiyu-cover-craft/scripts/optimize-covers.py \
  --input ./raw-covers \
  --out ./public/covers \
  --max-width 1200 \
  --max-kb 120 \
  --format webp
```
