#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadPlaywright, probeVideo, resolveFfmpeg, runExec } from './_runtime.mjs';

const THEMES = {
  'cream-paper': {
    bg: '#FCFBF7',
    bgPattern:
      'radial-gradient(circle at 50% 0%, rgba(253, 230, 138, 0.34), transparent 58%), linear-gradient(to right, rgba(24, 24, 27, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(24, 24, 27, 0.04) 1px, transparent 1px)',
    bgSize: '100% 100%, 32px 32px, 32px 32px',
    ink: '#18181B',
    muted: '#52525B',
    accent: '#F59E0B',
    highlight: '#FDE68A',
    chromeBg: '#F5F4EE',
    chromeBorder: '#18181B',
    pillBg: '#18181B',
    pillText: '#FFFFFF',
    captionBg: 'rgba(24, 24, 27, 0.94)',
    captionText: '#FCFBF7',
    captionBorder: 'rgba(253, 230, 138, 0.45)',
    endBg: '#FCFBF7',
  },
  'obsidian-brass': {
    bg: '#141311',
    bgPattern:
      'radial-gradient(circle at 50% 10%, rgba(226, 168, 86, 0.2), transparent 58%), linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
    bgSize: '100% 100%, 36px 36px, 36px 36px',
    ink: '#F5F2EB',
    muted: '#A8A29E',
    accent: '#E2A856',
    highlight: 'rgba(226, 168, 86, 0.25)',
    chromeBg: '#1F1D1A',
    chromeBorder: 'rgba(226, 168, 86, 0.45)',
    pillBg: '#E2A856',
    pillText: '#141311',
    captionBg: 'rgba(28, 25, 23, 0.95)',
    captionText: '#F5F2EB',
    captionBorder: 'rgba(226, 168, 86, 0.55)',
    endBg: '#141311',
  },
  'studio-gradient': {
    bg: '#EFF2F7',
    bgPattern:
      'radial-gradient(circle at 20% 15%, rgba(251, 191, 36, 0.24), transparent 45%), radial-gradient(circle at 80% 85%, rgba(56, 189, 248, 0.22), transparent 50%)',
    bgSize: '100% 100%',
    ink: '#0F172A',
    muted: '#475569',
    accent: '#D97706',
    highlight: '#FEF08A',
    chromeBg: '#FFFFFF',
    chromeBorder: '#0F172A',
    pillBg: '#0F172A',
    pillText: '#FFFFFF',
    captionBg: 'rgba(15, 23, 42, 0.94)',
    captionText: '#FFFFFF',
    captionBorder: 'rgba(255, 255, 255, 0.2)',
    endBg: '#EFF2F7',
  },
  'minimal-white': {
    bg: '#FFFFFF',
    bgPattern: 'none',
    bgSize: 'auto',
    ink: '#18181B',
    muted: '#71717A',
    accent: '#18181B',
    highlight: '#F4F4F5',
    chromeBg: '#FAFAFA',
    chromeBorder: '#E4E4E7',
    pillBg: '#18181B',
    pillText: '#FFFFFF',
    captionBg: 'rgba(24, 24, 27, 0.92)',
    captionText: '#FFFFFF',
    captionBorder: 'rgba(24, 24, 27, 0.15)',
    endBg: '#FFFFFF',
  },
};

function parseArgs(argv) {
  const args = argv.slice(2);
  let storyboardPath = '';
  let outDir = './output';
  let formats = ['16:9', '9:16', 'gif'];
  let sfx = false;
  let keepTemp = false;

  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--out-dir' && args[i + 1]) {
      outDir = args[++i];
    } else if (a === '--formats' && args[i + 1]) {
      formats = args[++i]
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
    } else if (a === '--sfx') {
      sfx = true;
    } else if (a === '--keep-temp') {
      keepTemp = true;
    } else if (!a.startsWith('-')) {
      storyboardPath = a;
    }
  }

  if (!storyboardPath) {
    console.error(
      'Usage: node scripts/render-video.mjs <storyboard.json> [--out-dir ./out] [--formats 16:9,9:16,gif] [--sfx] [--keep-temp]'
    );
    process.exit(1);
  }
  return { storyboardPath, outDir, formats, sfx, keepTemp };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function displayHost(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return `${u.hostname}:${u.port || '80'}${u.pathname === '/' ? '' : u.pathname}`;
    }
    return `${u.hostname}${u.pathname === '/' ? '' : u.pathname}`;
  } catch {
    return rawUrl;
  }
}

async function resolveActionTarget(page, action) {
  let locator;
  if (action.selector) {
    locator = page.locator(action.selector);
  } else if (action.text) {
    locator = page.getByText(action.text, { exact: false });
  } else {
    throw new Error(`Action "${action.type}" requires either "selector" or "text".`);
  }

  if (typeof action.nth === 'number') {
    locator = locator.nth(action.nth);
  } else {
    locator = locator.first();
  }

  await locator.waitFor({ state: 'visible', timeout: 12000 });
  return locator;
}

async function installDirectorOverlay(page, startX, startY) {
  await page.evaluate(
    ({ x0, y0 }) => {
      if (document.getElementById('yiyu-director-layer')) return;

      const root = document.createElement('div');
      root.id = 'yiyu-director-layer';
      root.style.cssText = [
        'position: fixed',
        'inset: 0',
        'pointer-events: none',
        'z-index: 2147483647',
        'overflow: hidden',
      ].join(';');

      const style = document.createElement('style');
      style.textContent = `
        @keyframes yiyu-ripple-pop {
          0% { transform: translate(-50%, -50%) scale(0.25); opacity: 0.95; }
          100% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
        }
        #yiyu-cursor-wrap {
          position: fixed;
          left: 0;
          top: 0;
          width: 32px;
          height: 36px;
          transform: translate(${x0}px, ${y0}px);
          transform-origin: 4px 4px;
          transition: scale 110ms ease-out;
          filter: drop-shadow(0 4px 10px rgba(0,0,0,0.28));
          will-change: transform;
        }
        .yiyu-click-ripple {
          position: fixed;
          width: 34px;
          height: 34px;
          border-radius: 9999px;
          border: 3px solid #F59E0B;
          background: rgba(253, 230, 138, 0.35);
          animation: yiyu-ripple-pop 460ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `;
      root.appendChild(style);

      const cursor = document.createElement('div');
      cursor.id = 'yiyu-cursor-wrap';
      cursor.innerHTML = `
        <svg width="28" height="32" viewBox="0 0 28 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3.5 2.5L23.5 16.5L13.5 18.2L18.4 27.6L14.6 29.4L9.8 19.8L3.5 24.8V2.5Z"
            fill="#FFFFFF" stroke="#18181B" stroke-width="2.2" stroke-linejoin="round"/>
        </svg>
      `;
      root.appendChild(cursor);
      document.documentElement.appendChild(root);

      document.body.style.transition = 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)';
      document.body.style.willChange = 'transform';

      window.__yiyuDirector = {
        pos: { x: x0, y: y0 },
        moveTo(tx, ty, ms = 550) {
          return new Promise((resolve) => {
            const sx = window.__yiyuDirector.pos.x;
            const sy = window.__yiyuDirector.pos.y;
            const dx = tx - sx;
            const dy = ty - sy;
            // Subtle curved arc offset
            const arcY = Math.min(48, Math.hypot(dx, dy) * 0.14);
            const t0 = performance.now();
            const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

            const tick = (now) => {
              const p = ms <= 0 ? 1 : Math.min(1, (now - t0) / ms);
              const e = ease(p);
              const cx = sx + dx * e;
              const cy = sy + dy * e - Math.sin(Math.PI * p) * arcY;
              window.__yiyuDirector.pos = { x: cx, y: cy };
              cursor.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
              if (p < 1) {
                requestAnimationFrame(tick);
              } else {
                window.__yiyuDirector.pos = { x: tx, y: ty };
                resolve();
              }
            };
            requestAnimationFrame(tick);
          });
        },
        clickPulse(x, y) {
          cursor.style.scale = '0.84';
          setTimeout(() => {
            cursor.style.scale = '1';
          }, 120);

          const ripple = document.createElement('div');
          ripple.className = 'yiyu-click-ripple';
          ripple.style.left = `${x}px`;
          ripple.style.top = `${y}px`;
          root.appendChild(ripple);
          setTimeout(() => ripple.remove(), 520);
        },
        setZoom(scale = 1, ox = 640, oy = 400) {
          if (!scale || Math.abs(scale - 1) < 0.01) {
            document.body.style.transform = 'scale(1)';
            return;
          }
          document.body.style.transformOrigin = `${ox}px ${oy}px`;
          document.body.style.transform = `scale(${scale})`;
        },
      };
    },
    { x0: startX, y0: startY }
  );
}

async function smoothScrollTo(page, targetY, durationMs = 700) {
  await page.evaluate(
    ({ y, ms }) =>
      new Promise((resolve) => {
        const y0 = window.scrollY;
        const dy = y - y0;
        if (Math.abs(dy) < 2 || ms <= 0) {
          window.scrollTo(0, y);
          resolve();
          return;
        }
        const t0 = performance.now();
        const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / ms);
          window.scrollTo(0, y0 + dy * ease(p));
          if (p < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      }),
    { y: targetY, ms: durationMs }
  );
}

async function recordLiveWebpage(chromium, storyboard, workDir) {
  const vp = {
    width: storyboard.viewport?.width || 1280,
    height: storyboard.viewport?.height || 800,
  };
  const rawVideoDir = path.join(workDir, 'raw-video');
  fs.mkdirSync(rawVideoDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  let videoPath = '';
  const clickTimestamps = [];
  const captionEvents = [];
  let recordEpochMs = Date.now();
  let actionStartMs = Date.now();
  let totalRecordedDurationSec = 0;

  try {
    const context = await browser.newContext({
      viewport: vp,
      deviceScaleFactor: 2,
      recordVideo: {
        dir: rawVideoDir,
        size: { width: vp.width, height: vp.height },
      },
    });
    const page = await context.newPage();
    recordEpochMs = Date.now();

    await page.goto(storyboard.url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(350);

    await installDirectorOverlay(page, Math.round(vp.width * 0.55), Math.round(vp.height * 0.55));
    await page.waitForTimeout(150);

    actionStartMs = Date.now();
    const tRel = () => Math.max(0, (Date.now() - actionStartMs) / 1000);
    const pushCaption = (text) => {
      if (!text) return;
      captionEvents.push({ timeSec: tRel(), text });
    };

    for (const action of storyboard.actions || []) {
      if (action.type === 'wait') {
        if (action.caption) pushCaption(action.caption);
        await page.waitForTimeout(action.ms ?? 800);
      } else if (action.type === 'scroll') {
        if (action.caption) pushCaption(action.caption);
        // Reset zoom briefly if scrolling to keep scroll coordinate natural
        await page.evaluate(() => window.__yiyuDirector?.setZoom(1));
        let destY = action.y ?? 0;
        if (action.selector || action.text) {
          const loc = await resolveActionTarget(page, action);
          const box = await loc.boundingBox();
          if (box) {
            const curScroll = await page.evaluate(() => window.scrollY);
            destY = Math.max(0, curScroll + box.y - Math.round(vp.height * 0.22));
          }
        }
        await smoothScrollTo(page, destY, action.smoothMs ?? 700);
        await page.waitForTimeout(action.holdMs ?? 250);
      } else if (action.type === 'hover' || action.type === 'click') {
        const loc = await resolveActionTarget(page, action);
        const box = await loc.boundingBox();
        if (!box) throw new Error(`Target element has no visible bounding box.`);
        // If outside viewport, scroll smoothly into comfortable middle area first
        if (box.y < 30 || box.y + box.height > vp.height - 30) {
          await page.evaluate(() => window.__yiyuDirector?.setZoom(1));
          const curScroll = await page.evaluate(() => window.scrollY);
          const targetScroll = Math.max(0, curScroll + box.y - Math.round(vp.height * 0.35));
          await smoothScrollTo(page, targetScroll, 550);
        }

        const freshBox = (await loc.boundingBox()) || box;
        const cx = freshBox.x + freshBox.width / 2;
        const cy = freshBox.y + freshBox.height / 2;

        await page.evaluate(
          ({ tx, ty, ms }) => window.__yiyuDirector?.moveTo(tx, ty, ms),
          { tx: cx, ty: cy, ms: action.moveMs ?? 520 }
        );
        await page.mouse.move(cx, cy);

        // Trigger caption right at the moment of hover/click arrival so visuals & subtitles match frame-for-frame
        if (action.caption) pushCaption(action.caption);

        if (action.type === 'click') {
          clickTimestamps.push(tRel());
          await page.evaluate(({ x, y }) => window.__yiyuDirector?.clickPulse(x, y), { x: cx, y: cy });
          await loc.click({ force: true });
          if (action.zoom && action.zoom > 1.01) {
            await page.evaluate(
              ({ z, ox, oy }) => window.__yiyuDirector?.setZoom(z, ox, oy),
              { z: action.zoom, ox: cx, oy: cy }
            );
          }
        }
        await page.waitForTimeout(action.holdMs ?? 900);
      } else if (action.type === 'resetZoom') {
        if (action.caption) pushCaption(action.caption);
        await page.evaluate(() => window.__yiyuDirector?.setZoom(1));
        await page.waitForTimeout(action.holdMs ?? 550);
      } else if (action.type === 'type') {
        if (action.caption) pushCaption(action.caption);
        const loc = await resolveActionTarget(page, action);
        const box = await loc.boundingBox();
        if (box) {
          const cx = box.x + Math.min(box.width * 0.4, 140);
          const cy = box.y + box.height / 2;
          await page.evaluate(
            ({ tx, ty, ms }) => window.__yiyuDirector?.moveTo(tx, ty, ms),
            { tx: cx, ty: cy, ms: 420 }
          );
          await loc.click();
        }
        await loc.fill('');
        await page.keyboard.type(action.value || '', { delay: action.charDelayMs ?? 45 });
        await page.waitForTimeout(action.holdMs ?? 600);
      }
    }

    await page.waitForTimeout(250);
    totalRecordedDurationSec = tRel();
    const videoObj = page.video();
    await page.close();
    await context.close();
    videoPath = await videoObj.path();
  } finally {
    await browser.close();
  }

  const trimStartSec = Math.max(0, (actionStartMs - recordEpochMs) / 1000);

  // Convert caption points into clean non-overlapping [start, end] segments
  const captions = [];
  for (let i = 0; i < captionEvents.length; i += 1) {
    const start = captionEvents[i].timeSec;
    const nextStart =
      i + 1 < captionEvents.length ? captionEvents[i + 1].timeSec - 0.04 : totalRecordedDurationSec;
    if (nextStart - start > 0.2) {
      captions.push({
        index: captions.length,
        text: captionEvents[i].text,
        start: Number(start.toFixed(3)),
        end: Number(nextStart.toFixed(3)),
      });
    }
  }

  return {
    videoPath,
    trimStartSec: Number(trimStartSec.toFixed(3)),
    durationSec: Number(totalRecordedDurationSec.toFixed(3)),
    clickTimestamps: clickTimestamps.map((t) => Number(t.toFixed(3))),
    captions,
  };
}

async function renderStudioPngLayers(chromium, storyboard, captions, workDir, format) {
  const theme = THEMES[storyboard.theme || 'cream-paper'] || THEMES['cream-paper'];
  const isVertical = format === '9:16';
  const width = isVertical ? 1080 : 1920;
  const height = isVertical ? 1920 : 1080;

  // Exact 16:10 video slots to preserve 1280x800 aspect ratio cleanly
  const slot = isVertical
    ? { x: 52, y: 492, w: 976, h: 610, chromeH: 36, radius: 18 }
    : { x: 240, y: 104, w: 1440, h: 900, chromeH: 38, radius: 18 };

  const hostLabel = escapeHtml(
    storyboard.displayUrl || storyboard.endCard?.url || displayHost(storyboard.url)
  );
  const hook = storyboard.hook || {};
  const endCard = storyboard.endCard || {
    brand: '一鱼 · YIYU®',
    headline: 'Build better products.',
    url: displayHost(storyboard.url),
    badge: 'YIYU MOTION',
  };

  const layerDir = path.join(workDir, `layers-${isVertical ? '9x16' : '16x9'}`);
  fs.mkdirSync(layerDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });

    // 1. Studio Stage Backdrop + Browser Frame Header
    const stageHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: ${width}px; height: ${height}px; overflow: hidden;
        background-color: ${theme.bg};
        background-image: ${theme.bgPattern};
        background-size: ${theme.bgSize};
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Inter, sans-serif;
        color: ${theme.ink};
      }
      .stage-shadow {
        position: absolute;
        left: ${slot.x}px;
        top: ${slot.y - slot.chromeH}px;
        width: ${slot.w}px;
        height: ${slot.h + slot.chromeH}px;
        border-radius: ${slot.radius}px;
        border: 2px solid ${theme.chromeBorder};
        box-shadow: 0 28px 70px -18px rgba(0,0,0,0.22), 0 8px 20px -8px rgba(0,0,0,0.12);
        background: ${theme.chromeBg};
        overflow: hidden;
      }
      .chrome-bar {
        height: ${slot.chromeH}px;
        padding: 0 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: ${theme.chromeBg};
        border-bottom: 1.5px solid ${theme.chromeBorder};
      }
      .dots { display: flex; gap: 7px; }
      .dot { width: 10px; height: 10px; border-radius: 50%; }
      .url-pill {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 13px;
        font-weight: 600;
        color: ${theme.muted};
        background: rgba(128,128,128,0.1);
        padding: 3px 14px;
        border-radius: 999px;
      }
      .hook-box {
        position: absolute;
        left: 64px;
        right: 64px;
        top: 118px;
        text-align: center;
      }
      .hook-badge {
        display: inline-block;
        padding: 7px 18px;
        border-radius: 999px;
        background: ${theme.highlight};
        color: #18181B;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.08em;
        margin-bottom: 22px;
        border: 1.5px solid rgba(24,24,27,0.16);
      }
      .hook-title {
        font-size: 62px;
        font-weight: 900;
        line-height: 1.18;
        letter-spacing: -0.02em;
        color: ${theme.ink};
      }
      .hook-sub {
        margin-top: 18px;
        font-size: 26px;
        font-weight: 500;
        color: ${theme.muted};
      }
      .vertical-brand {
        position: absolute;
        left: 0;
        right: 0;
        top: 1445px;
        text-align: center;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 20px;
        color: ${theme.muted};
        letter-spacing: 0.14em;
      }
      .top-bar-16x9 {
        position: absolute;
        left: 240px;
        right: 240px;
        top: 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 15px;
        font-weight: 700;
        color: ${theme.muted};
      }
    </style></head><body>
      ${
        isVertical
          ? `<div class="hook-box">
              ${hook.badge ? `<div class="hook-badge">${escapeHtml(hook.badge)}</div>` : ''}
              <div class="hook-title">${escapeHtml(hook.title || endCard.headline)}</div>
              ${hook.subtitle ? `<div class="hook-sub">${escapeHtml(hook.subtitle)}</div>` : ''}
            </div>`
          : `<div class="top-bar-16x9">
              <span>${escapeHtml(hook.badge || endCard.brand)}</span>
              <span>${escapeHtml(hook.title || '')}</span>
            </div>`
      }
      <div class="stage-shadow">
        <div class="chrome-bar">
          <div class="dots">
            <span class="dot" style="background:#FB7185"></span>
            <span class="dot" style="background:#FBBF24"></span>
            <span class="dot" style="background:#34D399"></span>
          </div>
          <div class="url-pill">${hostLabel}</div>
          <div style="width:44px"></div>
        </div>
      </div>
      ${isVertical ? `<div class="vertical-brand">${escapeHtml(endCard.brand)} · ${hostLabel}</div>` : ''}
    </body></html>`;

    const stagePath = path.join(layerDir, 'stage.png');
    await page.setContent(stageHtml, { waitUntil: 'load' });
    await page.screenshot({ path: stagePath });

    // 2. Rounded Alpha Mask PNG for exact slot dimensions (opaque bottom-rounded rect on transparent)
    const maskPage = await browser.newPage({
      viewport: { width: slot.w, height: slot.h },
      deviceScaleFactor: 1,
    });
    const maskHtml = `<!doctype html><html><body style="margin:0;width:${slot.w}px;height:${slot.h}px;background:transparent;">
      <div style="width:${slot.w}px;height:${slot.h}px;background:#FFFFFF;border-bottom-left-radius:${slot.radius - 2}px;border-bottom-right-radius:${slot.radius - 2}px;"></div>
    </body></html>`;
    const maskPath = path.join(layerDir, 'mask.png');
    await maskPage.setContent(maskHtml, { waitUntil: 'load' });
    await maskPage.screenshot({ path: maskPath, omitBackground: true });
    await maskPage.close();

    // 3. Timed Caption Pill PNGs (transparent background)
    const captionFiles = [];
    for (const cap of captions) {
      const capHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          width: ${width}px; height: ${height}px; background: transparent;
          font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Inter, sans-serif;
          display: flex; justify-content: center;
          align-items: ${isVertical ? 'flex-start' : 'flex-end'};
          padding: ${isVertical ? '1220px 56px 0' : '0 80px 30px'};
        }
        .pill {
          display: inline-flex;
          align-items: center;
          gap: 14px;
          padding: ${isVertical ? '18px 34px' : '12px 26px'};
          border-radius: 999px;
          background: ${theme.captionBg};
          color: ${theme.captionText};
          border: 1.5px solid ${theme.captionBorder};
          box-shadow: 0 18px 40px -12px rgba(0,0,0,0.35);
          font-size: ${isVertical ? '30px' : '22px'};
          font-weight: 700;
          letter-spacing: 0.01em;
          max-width: ${isVertical ? '920px' : '1160px'};
          text-align: center;
        }
        .dot {
          width: ${isVertical ? '12px' : '10px'};
          height: ${isVertical ? '12px' : '10px'};
          border-radius: 50%;
          background: #F59E0B;
          flex-shrink: 0;
        }
      </style></head><body>
        <div class="pill"><span class="dot"></span><span>${escapeHtml(cap.text)}</span></div>
      </body></html>`;
      const capPath = path.join(layerDir, `cap-${cap.index}.png`);
      await page.setContent(capHtml, { waitUntil: 'load' });
      await page.screenshot({ path: capPath, omitBackground: true });
      captionFiles.push({ ...cap, file: capPath });
    }

    // 4. Clean Brand End-Card PNG (keeps bottom 18% safe zone clear on 9:16)
    const endHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: ${width}px; height: ${height}px; overflow: hidden;
        background-color: ${theme.endBg};
        background-image: ${theme.bgPattern};
        background-size: ${theme.bgSize};
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Inter, sans-serif;
        color: ${theme.ink};
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: ${isVertical ? 'flex-start' : 'center'};
        padding-top: ${isVertical ? '540px' : '0'};
        text-align: center;
      }
      .fish-badge {
        display: inline-flex;
        align-items: center;
        gap: 14px;
        padding: 12px 26px;
        border-radius: 999px;
        background: ${theme.highlight};
        color: #18181B;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: ${isVertical ? '22px' : '18px'};
        font-weight: 800;
        letter-spacing: 0.14em;
        margin-bottom: 34px;
        border: 2px solid rgba(24,24,27,0.16);
      }
      .headline {
        font-size: ${isVertical ? '70px' : '74px'};
        font-weight: 900;
        letter-spacing: -0.025em;
        line-height: 1.15;
        max-width: ${isVertical ? '880px' : '1280px'};
      }
      .brand {
        margin-top: 22px;
        font-size: ${isVertical ? '32px' : '28px'};
        font-weight: 600;
        color: ${theme.muted};
      }
      .cta {
        margin-top: 44px;
        padding: ${isVertical ? '20px 44px' : '18px 40px'};
        border-radius: 18px;
        background: ${theme.pillBg};
        color: ${theme.pillText};
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: ${isVertical ? '32px' : '28px'};
        font-weight: 800;
        letter-spacing: 0.04em;
        box-shadow: 0 22px 44px -14px rgba(0,0,0,0.28);
      }
    </style></head><body>
      <div class="fish-badge">
        <svg width="32" height="24" viewBox="0 0 36 36" fill="none">
          <path d="M7 18L2.5 13.5V22.5L7 18Z" fill="#F59E0B" stroke="#18181B" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M7 18C10.5 11.5 17 9 23.5 11.5C26 12.5 28 14.5 29.5 18C28 21.5 26 23.5 23.5 24.5C17 27 10.5 24.5 7 18Z" fill="#FFFFFF" stroke="#18181B" stroke-width="2.4"/>
          <circle cx="23.5" cy="16.5" r="2" fill="#18181B"/>
        </svg>
        <span>${escapeHtml(endCard.badge || 'YIYU · 一鱼')}</span>
      </div>
      <div class="headline">${escapeHtml(endCard.headline)}</div>
      <div class="brand">${escapeHtml(endCard.brand)}</div>
      <div class="cta">${escapeHtml(endCard.url)}</div>
    </body></html>`;

    const endCardPath = path.join(layerDir, 'endcard.png');
    await page.setContent(endHtml, { waitUntil: 'load' });
    await page.screenshot({ path: endCardPath });

    return { width, height, slot, stagePath, maskPath, captionFiles, endCardPath };
  } finally {
    await browser.close();
  }
}

function composeMp4WithFfmpeg({
  ffmpeg,
  recording,
  layers,
  endDurationSec,
  outMp4Path,
  enableSfx,
}) {
  const { slot, stagePath, maskPath, captionFiles, endCardPath, width, height } = layers;
  const endDur = endDurationSec ?? 2.4;

  const args = ['-y'];
  // 0: raw recorded video (trimmed cleanly at actionStart)
  args.push('-ss', String(recording.trimStartSec), '-i', recording.videoPath);
  // 1: stage backdrop PNG (looped so finite video controls exact length)
  args.push('-loop', '1', '-i', stagePath);
  // 2: rounded slot alpha mask PNG (looped for alphamerge=shortest=1)
  args.push('-loop', '1', '-i', maskPath);
  // 3: endcard PNG looped
  args.push('-loop', '1', '-t', String(endDur), '-i', endCardPath);
  // 4..N: caption PNG overlays
  for (const cap of captionFiles) {
    args.push('-i', cap.file);
  }

  const filterParts = [];
  // Scale recorded video to exact slot & apply rounded bottom alpha mask
  filterParts.push(`[0:v]fps=60,scale=${slot.w}:${slot.h}:flags=lanczos,format=rgba[rec_scaled]`);
  filterParts.push(`[2:v]fps=60,format=rgba,alphaextract[slot_mask]`);
  filterParts.push(`[rec_scaled][slot_mask]alphamerge=shortest=1[rec_rounded]`);
  filterParts.push(`[1:v]fps=60,format=rgba[stage]`);
  filterParts.push(`[stage][rec_rounded]overlay=${slot.x}:${slot.y}:shortest=1[base0]`);

  let prevLabel = 'base0';
  for (let i = 0; i < captionFiles.length; i += 1) {
    const cap = captionFiles[i];
    const inIdx = 4 + i;
    const outLabel = `cap_${i}`;
    filterParts.push(
      `[${prevLabel}][${inIdx}:v]overlay=0:0:enable='between(t,${cap.start},${cap.end})'[${outLabel}]`
    );
    prevLabel = outLabel;
  }

  // Normalize main segment & end-card and concatenate
  filterParts.push(`[${prevLabel}]format=yuv420p,setsar=1[main_v]`);
  filterParts.push(
    `[3:v]fps=60,scale=${width}:${height},fade=t=in:st=0:d=0.25,format=yuv420p,setsar=1[end_v]`
  );
  filterParts.push(`[main_v][end_v]concat=n=2:v=1:a=0[vout]`);

  const mapArgs = ['-map', '[vout]'];

  // Optional zero-copyright synthesized mechanical click audio via FFmpeg sine + adelay
  if (enableSfx && recording.clickTimestamps.length > 0) {
    const totalDur = Number((recording.durationSec + endDur).toFixed(3));
    filterParts.push(`anullsrc=r=44100:cl=stereo:d=${totalDur}[sil]`);
    const mixLabels = ['[sil]'];
    for (let i = 0; i < recording.clickTimestamps.length; i += 1) {
      const delayMs = Math.max(0, Math.round(recording.clickTimestamps[i] * 1000));
      filterParts.push(
        `sine=frequency=960:sample_rate=44100:duration=0.032,afade=t=out:st=0.004:d=0.028,volume=0.28,aformat=sample_rates=44100:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[click_${i}]`
      );
      mixLabels.push(`[click_${i}]`);
    }
    filterParts.push(
      `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0[aout]`
    );
    mapArgs.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '128k', '-shortest');
  }

  args.push('-filter_complex', filterParts.join(';'));
  args.push(...mapArgs);
  args.push(
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-r',
    '60',
    '-movflags',
    '+faststart',
    outMp4Path
  );

  runExec(ffmpeg, args);
}

function generatePreviewGif(ffmpeg, mp4Path, gifPath, workDir) {
  const palettePath = path.join(workDir, 'palette.png');
  runExec(ffmpeg, [
    '-y',
    '-i',
    mp4Path,
    '-vf',
    'fps=12,scale=720:-1:flags=lanczos,palettegen=stats_mode=diff',
    palettePath,
  ]);
  runExec(ffmpeg, [
    '-y',
    '-i',
    mp4Path,
    '-i',
    palettePath,
    '-lavfi',
    'fps=12,scale=720:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3',
    gifPath,
  ]);
}

async function main() {
  const { storyboardPath, outDir, formats, sfx, keepTemp } = parseArgs(process.argv);
  const absStoryboard = path.resolve(storyboardPath);
  const storyboard = JSON.parse(fs.readFileSync(absStoryboard, 'utf8'));

  const name = storyboard.name || path.basename(absStoryboard, path.extname(absStoryboard));
  const absOutDir = path.resolve(outDir);
  fs.mkdirSync(absOutDir, { recursive: true });

  const { ffmpeg } = resolveFfmpeg();
  const { chromium } = loadPlaywright();

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yiyu-motion-'));
  try {
    const recording = await recordLiveWebpage(chromium, storyboard, workDir);
    const results = {
      name,
      url: storyboard.url,
      recordedDurationSec: recording.durationSec,
      clicksDetected: recording.clickTimestamps,
      captionsCount: recording.captions.length,
      outputs: {},
    };

    const endDur = storyboard.endCard?.durationSec ?? 2.4;
    let mp4ForGif = '';

    if (formats.includes('16:9')) {
      const layers16 = await renderStudioPngLayers(chromium, storyboard, recording.captions, workDir, '16:9');
      const out16 = path.join(absOutDir, `${name}-16x9.mp4`);
      composeMp4WithFfmpeg({
        ffmpeg,
        recording,
        layers: layers16,
        endDurationSec: endDur,
        outMp4Path: out16,
        enableSfx: sfx,
      });
      const meta16 = probeVideo(out16);
      results.outputs['16:9'] = {
        path: out16,
        sizeKB: Math.round(fs.statSync(out16).size / 1024),
        durationSec: meta16.durationSec,
      };
      mp4ForGif = out16;
    }

    if (formats.includes('9:16')) {
      const layers9 = await renderStudioPngLayers(chromium, storyboard, recording.captions, workDir, '9:16');
      const out9 = path.join(absOutDir, `${name}-9x16.mp4`);
      composeMp4WithFfmpeg({
        ffmpeg,
        recording,
        layers: layers9,
        endDurationSec: endDur,
        outMp4Path: out9,
        enableSfx: sfx,
      });
      const meta9 = probeVideo(out9);
      results.outputs['9:16'] = {
        path: out9,
        sizeKB: Math.round(fs.statSync(out9).size / 1024),
        durationSec: meta9.durationSec,
      };
      if (!mp4ForGif) mp4ForGif = out9;
    }

    if (formats.includes('gif') && mp4ForGif) {
      const outGif = path.join(absOutDir, `${name}-preview.gif`);
      generatePreviewGif(ffmpeg, mp4ForGif, outGif, workDir);
      results.outputs.gif = {
        path: outGif,
        sizeKB: Math.round(fs.statSync(outGif).size / 1024),
      };
    }

    if (keepTemp) {
      results.tempDir = workDir;
    }

    console.log(JSON.stringify(results, null, 2));
  } finally {
    if (!keepTemp) {
      fs.rmSync(workDir, { recursive: true, force: true });
    }
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
