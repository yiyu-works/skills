#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { loadPlaywright } from './_runtime.mjs';

function parseArgs(argv) {
  const args = { config: '', outDir: '' };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--out-dir') args.outDir = argv[++i];
    else if (!args.config) args.config = a;
  }
  if (!args.config || !args.outDir) {
    console.error('Usage: node capture-assets.mjs <launch.json> --out-dir <dir>');
    process.exit(1);
  }
  return args;
}

async function gotoClean(page, url, waitMs = 900) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() =>
    page.goto(url, { waitUntil: 'load', timeout: 45000 })
  );
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(waitMs);
}

async function clickTrigger(page, target) {
  if (!target) return false;
  try {
    if (target.selector) {
      const loc = page.locator(target.selector).first();
      if (await loc.count()) {
        await loc.scrollIntoViewIfNeeded();
        await loc.click({ timeout: 5000 });
        return true;
      }
    }
    if (target.text) {
      const loc = page.getByText(target.text, { exact: false }).first();
      if (await loc.count()) {
        await loc.scrollIntoViewIfNeeded();
        await loc.click({ timeout: 5000 });
        return true;
      }
    }
  } catch {
    // Best-effort compare click
  }
  return false;
}

async function renderFallbackAiSlopPng(browser, outPath) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await page.setContent(`<!doctype html><html><body style="margin:0;height:800px;background:linear-gradient(135deg,#1E1B4B 0%,#312E81 52%,#581C87 100%);font-family:-apple-system,PingFang SC,sans-serif;color:#F8FAFC;display:flex;align-items:center;justify-content:center;padding:48px;">
    <div style="width:100%;max-width:960px;background:rgba(15,23,42,.72);border:1px solid rgba(167,139,250,.55);border-radius:24px;padding:44px;box-shadow:0 28px 80px rgba(99,102,241,.5);">
      <div style="display:flex;gap:10px;margin-bottom:20px;">
        <span style="padding:6px 14px;border-radius:99px;background:linear-gradient(90deg,#6366F1,#EC4899);font-size:13px;font-weight:700;">AI 默认初版模板</span>
        <span style="padding:6px 14px;border-radius:99px;background:rgba(167,139,250,.2);border:1px solid rgba(167,139,250,.5);font-size:13px;">紫蓝渐变 + 发光阴影</span>
      </div>
      <div style="font-size:44px;font-weight:800;line-height:1.15;margin-bottom:16px;">Next-Gen AI Platform For Future Builders</div>
      <div style="font-size:18px;color:#C7D2FE;line-height:1.6;margin-bottom:28px;">空洞大词 + 发光阴影 + 四处漂浮徽章：访客扫一眼就关掉的典型 AI 生成模板。</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;">
        <div style="padding:18px;border-radius:14px;background:rgba(99,102,241,.22);border:1px solid rgba(165,180,252,.4);">卡片 A · 拥挤文案</div>
        <div style="padding:18px;border-radius:14px;background:rgba(236,72,153,.18);border:1px solid rgba(244,114,182,.4);">卡片 B · 发光阴影</div>
        <div style="padding:18px;border-radius:14px;background:rgba(56,189,248,.18);border:1px solid rgba(125,211,252,.4);">卡片 C · 主按钮打架</div>
      </div>
    </div>
  </body></html>`);
  await page.screenshot({ path: outPath });
  await page.close();
}

async function main() {
  const args = parseArgs(process.argv);
  const configPath = path.resolve(args.config);
  const launch = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const outDir = path.resolve(args.outDir);
  const capDir = path.join(outDir, '_captures');
  fs.mkdirSync(capDir, { recursive: true });

  const captures = launch.captures || {};
  const desktopUrl = captures.desktopUrl || launch.url;
  const secondaryUrl = captures.secondaryUrl || '';
  const mobileUrl = captures.mobileUrl || desktopUrl;
  const compareCfg = captures.compare || {};

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ headless: true });

  const manifest = {
    desktopUrl,
    secondaryUrl,
    mobileUrl,
    files: {},
  };

  try {
    // 1. Hero Desktop (1440x900 @2x)
    const deskPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await gotoClean(deskPage, desktopUrl, 1000);
    const heroDesktopPath = path.join(capDir, 'hero-desktop.png');
    await deskPage.screenshot({ path: heroDesktopPath });
    manifest.files.heroDesktop = heroDesktopPath;

    // 2. Secondary Desktop (optional feature / workbench gallery)
    if (secondaryUrl) {
      await gotoClean(deskPage, secondaryUrl, 1000);
      if (captures.secondaryScrollY) {
        await deskPage.evaluate((y) => window.scrollTo(0, y), captures.secondaryScrollY);
        await deskPage.waitForTimeout(450);
      }
      const secDesktopPath = path.join(capDir, 'secondary-desktop.png');
      await deskPage.screenshot({ path: secDesktopPath });
      manifest.files.secondaryDesktop = secDesktopPath;
    } else {
      await deskPage.evaluate(() => window.scrollTo(0, 520));
      await deskPage.waitForTimeout(450);
      const secDesktopPath = path.join(capDir, 'secondary-desktop.png');
      await deskPage.screenshot({ path: secDesktopPath });
      manifest.files.secondaryDesktop = secDesktopPath;
    }
    await deskPage.close();

    // 3. Mobile 390x844 @2x
    const mobPage = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    await gotoClean(mobPage, mobileUrl, 1000);
    const mobilePath = path.join(capDir, 'mobile.png');
    await mobPage.screenshot({ path: mobilePath });
    manifest.files.mobile = mobilePath;
    await mobPage.close();

    // 4. Before / After high-contrast capture
    const beforePath = path.join(capDir, 'before.png');
    const afterPath = path.join(capDir, 'after.png');

    if (compareCfg.url) {
      const cmpPage = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      await gotoClean(cmpPage, compareCfg.url, 1000);

      let clipBox = null;
      if (compareCfg.clipSelector) {
        clipBox = await cmpPage.locator(compareCfg.clipSelector).first().boundingBox().catch(() => null);
      }

      if (compareCfg.beforeClick) {
        await clickTrigger(cmpPage, compareCfg.beforeClick);
        await cmpPage.waitForTimeout(600);
      }
      await cmpPage.screenshot({ path: beforePath, ...(clipBox ? { clip: clipBox } : {}) });

      if (compareCfg.afterClick) {
        await clickTrigger(cmpPage, compareCfg.afterClick);
        await cmpPage.waitForTimeout(600);
      }
      await cmpPage.screenshot({ path: afterPath, ...(clipBox ? { clip: clipBox } : {}) });
      await cmpPage.close();
    } else if (compareCfg.beforeUrl && compareCfg.afterUrl) {
      const cmpPage = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      await gotoClean(cmpPage, compareCfg.beforeUrl, 900);
      await cmpPage.screenshot({ path: beforePath });
      await gotoClean(cmpPage, compareCfg.afterUrl, 900);
      await cmpPage.screenshot({ path: afterPath });
      await cmpPage.close();
    } else {
      await renderFallbackAiSlopPng(browser, beforePath);
      fs.copyFileSync(heroDesktopPath, afterPath);
    }

    manifest.files.before = beforePath;
    manifest.files.after = afterPath;
  } finally {
    await browser.close();
  }

  const manifestPath = path.join(capDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
