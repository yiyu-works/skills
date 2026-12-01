---
name: yiyu-browser-qa
description: Mandatory real-browser verification across desktop (1280x800) and mobile (390x844) viewports checking HTTP status, image loading, layout overflow, and console errors.
---

# Yiyu Browser QA · 真浏览器双视口视觉验收

Use this skill after building or deploying any frontend site, landing page, or static asset update—never declare visual work complete from `npm run build` alone.

## 1. Automated Asset & Network Checks
- Load the target URL (`localhost` or production HTTPS) and wait for `networkidle`.
- Assert **zero** console errors and **zero** failed HTTP responses (`>= 400`, especially catching `403 Forbidden` from wrong file permissions or `404` on moved assets).
- Assert every visible `<img>` satisfies `img.complete && img.naturalWidth > 0`.

## 2. Dual-Viewport Visual Inspection
- **Desktop (`1280×800`)**: Inspect header alignment, multi-column grid symmetry, image aspect ratios, and modal/overlay readability.
- **Mobile (`390×844`)**: Verify `document.documentElement.scrollWidth <= window.innerWidth` (no horizontal overflow), wrapping behavior on nav pills, and readable contrast.

## 3. Evidence-Based Sign-off
- Capture and actually view screenshots before reporting success; list exact verified URLs, viewports, and any remaining issues honestly.
