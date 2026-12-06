---
name: yiyu-browser-qa
description: Mandatory real-browser verification across desktop (1280x800) and mobile (390x844) viewports; includes a runnable Playwright audit script checking HTTP status, broken images, horizontal overflow, console errors, and capturing screenshots.
---

# Yiyu Browser QA · 真浏览器双视口视觉验收工程包

Use this skill after building or deploying any frontend site, landing page, or static asset update—never declare visual work complete from `npm run build` alone.

## Engineering Pack Contents
- [`scripts/qa-audit.mjs`](scripts/qa-audit.mjs): Automated Playwright auditor that tests both Desktop (`1280×800`) and Mobile (`390×844`), asserts `0` console errors, `0` failed HTTP responses (`>= 400`), `0` broken visible images, and `0` horizontal overflow, and saves full-page screenshots + `qa-report.json`.

## Run Dual-Viewport Audit

```bash
node skills/yiyu-browser-qa/scripts/qa-audit.mjs \
  http://127.0.0.1:8000 \
  http://127.0.0.1:8000/pricing \
  --out ./qa-report
```

Inspect the generated screenshots in `./qa-report/` before signing off.
