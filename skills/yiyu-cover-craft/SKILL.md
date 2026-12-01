---
name: yiyu-cover-craft
description: Generate cohesive, text-free 3D/editorial cover images with left-side negative space, CSS scrim typography overlays, and automatic web compression.
---

# Yiyu Cover Craft · 系列精装封面流水线

Use this skill when creating book covers, article thumbnails, or product showcase visuals across a multi-item grid.

## 1. Strict Text-Free Image Rule
- **NEVER** ask image models to render Chinese characters, titles, chapter numbers, or badges inside the image (`NO text, NO letters, NO numbers, NO watermarks`).
- Render all titles, chapter indices, and `PRO`/`NEW` pills in frontend HTML/CSS over a gradient scrim so typography stays razor-sharp and editable.

## 2. Cohesive Composition Template
- Lock one shared studio style across the entire series (e.g. matte obsidian `#141311`, anodized warm brass `#e2a856`, studio rim lighting, architectural hairline grid).
- Place the primary 3D object/metaphor on the **right 60%**; keep generous dark negative space on the **left and bottom-left** for title contrast.

## 3. Mandatory Web Optimization & Permissions
- Resize large renders to max `1200px` width and compress JPEGs (`< 120KB`) or WebP before committing to `public/`.
- Always verify file permissions are world-readable (`chmod 644`) before deploying to Nginx so static assets never return HTTP 403.
