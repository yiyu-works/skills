---
name: yiyu-motion-launch
description: Automated "Screen Studio" product launch video director powered by Playwright + FFmpeg. Inspects live webpages, records smooth curved cursor motion, click ripples, and camera zoom from declarative storyboards, then exports 16:9 (1080p), 9:16 (vertical with 18% safe zone), and optimized GIF previews with zero video editing or voiceover.
---

# Yiyu Motion Launch · 网页一键成片导演引擎

Use this skill whenever the user wants a product launch video, interactive before/after demo, Xiaohongshu / Douyin vertical promo (`9:16`), X / Product Hunt showcase (`16:9`), or GitHub README animated preview (`GIF`) generated directly from a live URL or local dev server.

**Requirements**: Node.js `18+`, `playwright` + Chromium, and `ffmpeg` + `ffprobe`.

---

## 4-Step Director Workflow (Follow in Order)

### Step 1: Inspect the Target Page (Never Guess Selectors)
Before writing any storyboard, scan the target URL (`http://localhost:5174` or `https://...`) so you have exact text labels and vertical positions:

```bash
node scripts/inspect-page.mjs <url> --viewport 1280x800 --out inspect.json
```

Review `elements[]` in `inspect.json` (`selector`, `text`, `aboveFold`, `box`). Pick clear, visible interactive triggers (`click`, `hover`, `type`) that visually demonstrate the product's "Aha!" moment within 12–15 seconds.

### Step 2: Draft `storyboard.json` (15-Second Silent Formula)
Start from one of the 3 curated templates in `templates/` (`before-after.json`, `product-tour.json`, `feature-zoom.json`) and consult `references/hooks-and-pacing.md` for copywriting and pacing.

Supported schema:
```json
{
  "name": "my-launch",
  "url": "https://example.com/",
  "theme": "cream-paper",
  "viewport": { "width": 1280, "height": 800 },
  "hook": {
    "badge": "3 秒洗掉网页「AI 味」",
    "title": "普通 AI 模板 vs 编辑部质感",
    "subtitle": "不用重学设计，点一下亲眼看区别"
  },
  "endCard": {
    "durationSec": 2.4,
    "badge": "YIYU® · 一鱼实战",
    "headline": "Build better products.",
    "brand": "一鱼手册 × Yiyu UI & Skills",
    "url": "yiyuworks.com"
  },
  "actions": [
    { "type": "wait", "ms": 600, "caption": "开头痛点说明" },
    { "type": "scroll", "selector": "article", "smoothMs": 700, "holdMs": 300 },
    { "type": "click", "text": "按钮文案", "moveMs": 550, "zoom": 1.28, "holdMs": 1300, "caption": "展示变化" },
    { "type": "resetZoom", "holdMs": 500 }
  ]
}
```

#### Themes (`theme`)
- `cream-paper` — Warm `#FCFBF7` graph-paper studio with amber `#F59E0B` accents (great for indie/editorial tools)
- `obsidian-brass` — Deep `#141311` dark studio with brushed brass `#E2A856` accents
- `studio-gradient` — Soft slate/amber atmospheric gradient
- `minimal-white` — Pure `#FFFFFF` neutral showcase

#### Supported Action Types (`actions[]`)
- `wait`: `{ type: 'wait', ms, caption? }`
- `scroll`: `{ type: 'scroll', y? | selector? | text?, smoothMs?, holdMs?, caption? }`
- `hover`: `{ type: 'hover', selector? | text?, nth?, moveMs?, holdMs?, caption? }`
- `click`: `{ type: 'click', selector? | text?, nth?, moveMs?, zoom?, holdMs?, caption? }`
  - `zoom` (e.g. `1.22`–`1.35`) triggers a smooth Screen-Studio camera zoom centered on the clicked target!
- `resetZoom`: `{ type: 'resetZoom', holdMs?, caption? }`
- `type`: `{ type: 'type', selector, value, charDelayMs?, holdMs?, caption? }`

### Step 3: Render Multi-Format Video (`16:9` + `9:16` + `GIF`)
Run the director & FFmpeg compositor:

```bash
node scripts/render-video.mjs storyboard.json --out-dir ./output --formats 16:9,9:16,gif --sfx
```

What this automatically handles:
1. Injects a curved cubic-bezier macOS SVG cursor, expanding click ripples, and smooth CSS camera zoom (without distorting cursor coordinates).
2. Trims initial blank navigation frames automatically (`-ss trimStartSec`).
3. Renders crisp CJK studio backdrops, rounded macOS browser frames, timed caption pills, and a clean brand end-card via Chromium PNG layers (zero `drawtext` font errors).
4. Enforces the mandatory **18% bottom safe zone** on `9:16` vertical exports (see `references/platform-safe-zones.md`).
5. Synthesizes subtle zero-copyright mechanical click audio (`--sfx`) via FFmpeg `sine` + `adelay` + `amix`.
6. Exports H.264 60fps `yuv420p` MP4s (`+faststart`) and a palette-optimized 800px `15fps` GIF.

### Step 4: Mandatory 4-Frame Visual QA Before Delivery
Never deliver an uninspected video. Run `check-frames.mjs` on every exported MP4 and inspect the generated contact sheets:

```bash
node scripts/check-frames.mjs ./output/my-launch-16x9.mp4 --out ./output/contact-16x9.png
node scripts/check-frames.mjs ./output/my-launch-9x16.mp4 --out ./output/contact-9x16.png
```

Verify in both contact sheets:
- All Chinese & English text is crisp with zero clipping or overlap.
- Rounded browser slot aligns cleanly inside the studio backdrop with no black bars.
- Virtual cursor and UI state changes are clearly visible across frames.
- On `9:16`, the bottom 18% remains clean and unobstructed.
- The end-card renders cleanly with brand headline and URL.

---

## References & Templates
- [`templates/before-after.json`](templates/before-after.json) — Pain-point contrast reveal flow
- [`templates/product-tour.json`](templates/product-tour.json) — 3-step SaaS homepage tour
- [`templates/feature-zoom.json`](templates/feature-zoom.json) — Macro close-up interactive workbench demo
- [`references/hooks-and-pacing.md`](references/hooks-and-pacing.md) — 15s timing formula & 18 proven X/Xiaohongshu hooks
- [`references/platform-safe-zones.md`](references/platform-safe-zones.md) — Exact pixel layout & safe-zone dimensions
