#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright } from './_runtime.mjs';
import { CJK_FONT_STACK, CRAFT_STYLES, MONO_FONT_STACK, escapeHtml, fileToDataUri, getCraftStyle } from './_styles.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = { config: '', outDir: '', style: '', benchmarkStyles: false };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--out-dir') args.outDir = argv[++i];
    else if (a === '--style') args.style = argv[++i];
    else if (a === '--benchmark-styles') args.benchmarkStyles = true;
    else if (!args.config) args.config = a;
  }
  if (!args.config || !args.outDir) {
    console.error('Usage: node render-posters.mjs <launch.json> --out-dir <dir> [--style <id>] [--benchmark-styles]');
    process.exit(1);
  }
  return args;
}

function baseCardShell({ width, height, style, bodyHtml }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: ${style.stageCssBg};
    background-size: ${style.bgSize};
    color: ${style.textPrimary};
    font-family: ${CJK_FONT_STACK};
    -webkit-font-smoothing: antialiased;
  }
  .page {
    position: relative;
    width: ${width}px;
    height: ${height}px;
    padding: 68px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 20px;
    border-radius: 999px;
    background: ${style.accentSoftBg};
    border: 1.5px solid ${style.accentBorder};
    color: ${style.accentSoftText};
    font-size: 22px;
    font-weight: 800;
  }
  .dot { width: 10px; height: 10px; border-radius: 999px; background: ${style.accent}; }
  .num-badge {
    font-family: ${MONO_FONT_STACK};
    font-size: 22px;
    font-weight: 800;
    color: ${style.textMuted};
    padding: 8px 18px;
    border-radius: 999px;
    border: 1.5px solid ${style.borderColor};
    background: ${style.cardBg};
  }
  .frame {
    border-radius: 22px;
    background: ${style.cardBg};
    border: 1.5px solid ${style.chromeBorder};
    box-shadow: ${style.shadowStage};
    overflow: hidden;
  }
  .chrome {
    height: 44px;
    background: ${style.chromeBg};
    border-bottom: 1px solid ${style.chromeBorder};
    padding: 0 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .dots { display: flex; gap: 8px; }
  .cdot { width: 11px; height: 11px; border-radius: 999px; }
  .url-text {
    font-family: ${MONO_FONT_STACK};
    font-size: 14px;
    color: ${style.chromeTitleColor};
    font-weight: 600;
  }
  .footer-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 22px;
    border-top: 1.5px solid ${style.borderColor};
    font-size: 22px;
    color: ${style.textMuted};
    font-weight: 600;
  }
  .footer-url {
    font-family: ${MONO_FONT_STACK};
    font-size: 21px;
    font-weight: 800;
    color: ${style.textPrimary};
  }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

function buildCoverCard(launch, style, assets) {
  const hook = launch.hook || {};
  const endCard = launch.endCard || {};
  const host = escapeHtml(launch.displayUrl || 'yiyuworks.com');

  return baseCardShell({
    width: 1242,
    height: 1656,
    style,
    bodyHtml: `<div class="page">
      <div>
        <div class="header-row" style="margin-bottom:36px;">
          <div class="pill"><span class="dot"></span><span>${escapeHtml(hook.badge || 'LAUNCH STUDIO')}</span></div>
          <div class="num-badge">01 / 04</div>
        </div>
        <h1 style="font-size:74px;font-weight:900;line-height:1.12;letter-spacing:-0.03em;margin-bottom:24px;">
          ${escapeHtml(hook.title || '同一个 AI 网页，只改 4 处细节')}
        </h1>
        <p style="font-size:32px;line-height:1.5;color:${style.textMuted};max-width:1020px;">
          ${escapeHtml(hook.subtitle || '直接看实机截图：3D 舞台展示 + 手机适配 + 社媒套图一键生成')}
        </p>
      </div>

      <div style="position:relative;perspective:1600px;margin:24px 0;">
        <div class="frame" style="transform:rotateX(4deg) rotateY(-4deg);">
          <div class="chrome">
            <div class="dots">
              <span class="cdot" style="background:#FB7185"></span>
              <span class="cdot" style="background:#FBBF24"></span>
              <span class="cdot" style="background:#34D399"></span>
            </div>
            <div class="url-text">${host}</div>
            <div style="width:40px"></div>
          </div>
          <div style="height:680px;overflow:hidden;background:${style.pageBg};">
            <img src="${assets.desktopUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>
      </div>

      <div class="footer-row">
        <span>${escapeHtml(endCard.brand || '一鱼 · YIYU® 开源实战工具')}</span>
        <span class="footer-url">${host} →</span>
      </div>
    </div>`,
  });
}

function buildCompareCard(launch, style, assets) {
  const compare = launch.compare || {};
  const callouts = (compare.callouts || [
    '01 去掉紫蓝霓虹渐变',
    '02 1px 细边框代替大光晕',
    '03 一屏只留 1 个主按钮',
    '04 桌面与手机端双视口齐整',
  ]).slice(0, 4);
  const host = escapeHtml(launch.displayUrl || 'yiyuworks.com');

  return baseCardShell({
    width: 1242,
    height: 1656,
    style,
    bodyHtml: `<div class="page">
      <div>
        <div class="header-row" style="margin-bottom:28px;">
          <div class="pill"><span class="dot"></span><span>BEFORE vs AFTER 实拍对照</span></div>
          <div class="num-badge">02 / 04</div>
        </div>
        <h2 style="font-size:60px;font-weight:900;line-height:1.15;letter-spacing:-0.025em;">
          ${escapeHtml(compare.headline || '只改 4 处结构，从模板感变成真产品')}
        </h2>
      </div>

      <div style="display:flex;flex-direction:column;gap:24px;">
        <div class="frame" style="box-shadow:${style.shadowSoft};">
          <div style="padding:14px 22px;background:#312E81;color:#EDE9FE;display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:22px;">
            <span>BEFORE · 常见 AI 默认紫蓝模板</span>
            <span style="font-family:${MONO_FONT_STACK};font-size:18px;opacity:0.85;">✕ 荧光渐变 + 重阴影</span>
          </div>
          <div style="height:360px;overflow:hidden;">
            <img src="${assets.beforeUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>

        <div class="frame" style="border-color:${style.accentBorder};">
          <div style="padding:14px 22px;background:${style.pillBg};color:${style.pillText};display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:22px;">
            <span>AFTER · 一鱼重构后实机画面</span>
            <span style="font-family:${MONO_FONT_STACK};font-size:18px;">✓ 清晰克制</span>
          </div>
          <div style="height:380px;overflow:hidden;">
            <img src="${assets.afterUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          ${callouts
            .map(
              (c) => `<div style="background:${style.cardBg};border:1.5px solid ${style.borderColor};border-radius:14px;padding:16px 20px;font-size:23px;font-weight:700;box-shadow:${style.shadowSoft};">${escapeHtml(c)}</div>`
            )
            .join('')}
        </div>
      </div>

      <div class="footer-row">
        <span>向左滑看桌面 + 手机双端实拍</span>
        <span class="footer-url">${host}</span>
      </div>
    </div>`,
  });
}

function buildFeaturesCard(launch, style, assets) {
  const showcase = launch.showcase || {};
  const bullets = (showcase.bullets || [
    '在线实时交互工作台：现场切换配色、测断网续传与付费墙边界',
    '390px 真手机视口同步渲染，拒绝只在桌面端好看的半成品',
    '同一套素材直接派生 16:9 / 9:16 宣发片与小红书 3:4 套图',
  ]).slice(0, 3);
  const host = escapeHtml(showcase.secondaryDisplayUrl || launch.displayUrl || 'ui.yiyuworks.com');

  return baseCardShell({
    width: 1242,
    height: 1656,
    style,
    bodyHtml: `<div class="page">
      <div>
        <div class="header-row" style="margin-bottom:28px;">
          <div class="pill"><span class="dot"></span><span>桌面 + 手机双端真机呈现</span></div>
          <div class="num-badge">03 / 04</div>
        </div>
        <h2 style="font-size:58px;font-weight:900;line-height:1.15;letter-spacing:-0.025em;">
          ${escapeHtml(showcase.headline || '不止截一张图，一次验证双端体验')}
        </h2>
      </div>

      <div style="position:relative;height:680px;margin:10px 0;">
        <div class="frame" style="width:930px;">
          <div class="chrome">
            <div class="dots">
              <span class="cdot" style="background:#FB7185"></span>
              <span class="cdot" style="background:#FBBF24"></span>
              <span class="cdot" style="background:#34D399"></span>
            </div>
            <div class="url-text">${host}</div>
            <div style="width:40px"></div>
          </div>
          <div style="height:540px;overflow:hidden;">
            <img src="${assets.secondaryUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>

        <div style="position:absolute;right:0;bottom:0;width:300px;height:600px;border-radius:42px;background:#141417;padding:11px;border:2px solid #27272A;box-shadow:0 30px 70px rgba(0,0,0,0.36);">
          <div style="position:relative;width:100%;height:100%;border-radius:32px;overflow:hidden;background:${style.pageBg};">
            <div style="position:absolute;top:10px;left:50%;transform:translateX(-50%);width:76px;height:18px;border-radius:999px;background:#09090B;z-index:5;"></div>
            <img src="${assets.mobileUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;">
        ${bullets
          .map(
            (b, i) => `<div style="display:flex;align-items:center;gap:16px;background:${style.cardBg};border:1.5px solid ${style.borderColor};border-radius:16px;padding:18px 22px;">
              <span style="font-family:${MONO_FONT_STACK};font-weight:800;font-size:20px;padding:6px 12px;border-radius:8px;background:${style.accentSoftBg};color:${style.accentSoftText};">0${i + 1}</span>
              <span style="font-size:24px;font-weight:700;line-height:1.4;">${escapeHtml(b)}</span>
            </div>`
          )
          .join('')}
      </div>

      <div class="footer-row">
        <span>向左滑看命令行安装与全套导出清单</span>
        <span class="footer-url">${host}</span>
      </div>
    </div>`,
  });
}

function buildCtaCard(launch, style) {
  const install = launch.install || {};
  const endCard = launch.endCard || {};
  const deliverables = launch.deliverables || [
    { badge: 'MODE A', title: '16:9 电影发布片', sub: '含立体声音乐与转场音效' },
    { badge: 'MODE B', title: '9:16 竖屏短片', sub: '底部预留 18% 平台安全区' },
    { badge: 'MODE C', title: '3:4 高清套图 × 4', sub: '直接导出 1242×1656 小红书可用' },
  ];
  const cmd = escapeHtml(install.command || 'npx skills add yiyu-works/skills --skill yiyu-motion-launch');
  const host = escapeHtml(endCard.url || launch.displayUrl || 'yiyuworks.com');

  return baseCardShell({
    width: 1242,
    height: 1656,
    style,
    bodyHtml: `<div class="page">
      <div>
        <div class="header-row" style="margin-bottom:32px;">
          <div class="pill"><span class="dot"></span><span>开源免费 · 一行命令接入 Agent</span></div>
          <div class="num-badge">04 / 04</div>
        </div>
        <h1 style="font-size:74px;font-weight:900;line-height:1.12;letter-spacing:-0.03em;margin-bottom:20px;">
          ${escapeHtml(endCard.headline || 'Build better products.')}
        </h1>
        <p style="font-size:30px;color:${style.textMuted};line-height:1.5;">
          ${escapeHtml(endCard.brand || '兼容 Claude Code / Cursor / Codex，丢给它一个网址，3 分钟导出全套上线宣传物料。')}
        </p>
      </div>

      <div style="display:flex;flex-direction:column;gap:24px;">
        <div style="border-radius:22px;background:#141418;border:1.5px solid #2E2E36;padding:30px 32px;color:#FAFAFA;box-shadow:${style.shadowStage};">
          <div style="font-family:${MONO_FONT_STACK};font-size:17px;color:#A1A1AA;margin-bottom:14px;">终端运行安装</div>
          <div style="font-family:${MONO_FONT_STACK};font-size:26px;font-weight:700;line-height:1.45;word-break:break-all;">
            <span style="color:#F59E0B;">$</span> ${cmd}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          ${deliverables
            .map(
              (d) => `<div style="background:${style.cardBg};border:1.5px solid ${style.borderColor};border-radius:18px;padding:22px 26px;display:flex;align-items:center;justify-content:space-between;gap:16px;box-shadow:${style.shadowSoft};">
                <div>
                  <div style="font-size:28px;font-weight:800;margin-bottom:4px;">${escapeHtml(d.title)}</div>
                  <div style="font-size:22px;color:${style.textMuted};">${escapeHtml(d.sub)}</div>
                </div>
                <span style="font-family:${MONO_FONT_STACK};font-size:18px;font-weight:800;padding:8px 16px;border-radius:10px;background:${style.accentSoftBg};color:${style.accentSoftText};white-space:nowrap;">${escapeHtml(d.badge)}</span>
              </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="footer-row">
        <span>欢迎 Star & 试用反馈</span>
        <span class="footer-url">${host}</span>
      </div>
    </div>`,
  });
}

function buildOgCard(launch, style, assets) {
  const hook = launch.hook || {};
  const endCard = launch.endCard || {};
  const host = escapeHtml(endCard.url || launch.displayUrl || 'yiyuworks.com');

  return baseCardShell({
    width: 1200,
    height: 630,
    style,
    bodyHtml: `<div style="width:1200px;height:630px;padding:54px 60px;display:grid;grid-template-columns:1.05fr 1fr;gap:42px;align-items:center;">
      <div style="display:flex;flex-direction:column;justify-content:space-between;height:100%;">
        <div class="pill" style="align-self:flex-start;font-size:16px;padding:8px 16px;">
          <span class="dot"></span><span>${escapeHtml(hook.badge || 'YIYU LAUNCH STUDIO')}</span>
        </div>
        <div>
          <h1 style="font-size:48px;font-weight:900;line-height:1.14;letter-spacing:-0.03em;margin-bottom:16px;">
            ${escapeHtml(hook.title || '一个网址，3 分钟导出全套上线大片')}
          </h1>
          <p style="font-size:21px;line-height:1.5;color:${style.textMuted};">
            ${escapeHtml(hook.subtitle || '16:9 / 9:16 电影片 + 小红书 3:4 套图 + 立体声配乐')}
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:14px;">
          <span style="font-family:${MONO_FONT_STACK};font-size:18px;font-weight:800;padding:10px 20px;border-radius:999px;background:${style.pillBg};color:${style.pillText};">${host}</span>
          <span style="font-size:17px;color:${style.textMuted};font-weight:600;">${escapeHtml(endCard.headline || 'Build better products.')}</span>
        </div>
      </div>

      <div style="perspective:1400px;">
        <div class="frame" style="transform:rotateY(-8deg) rotateX(4deg);">
          <div class="chrome" style="height:34px;">
            <div class="dots">
              <span class="cdot" style="background:#FB7185;width:9px;height:9px;"></span>
              <span class="cdot" style="background:#FBBF24;width:9px;height:9px;"></span>
              <span class="cdot" style="background:#34D399;width:9px;height:9px;"></span>
            </div>
            <div class="url-text" style="font-size:12px;">${host}</div>
            <div style="width:28px"></div>
          </div>
          <div style="height:350px;overflow:hidden;">
            <img src="${assets.desktopUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>
      </div>
    </div>`,
  });
}

function buildBenchmarkCard(launch, style, assets) {
  const host = escapeHtml(launch.displayUrl || 'yiyuworks.com');
  return baseCardShell({
    width: 1280,
    height: 720,
    style,
    bodyHtml: `<div style="width:1280px;height:720px;padding:42px 52px;display:flex;flex-direction:column;justify-content:space-between;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:14px;">
          <div class="pill" style="font-size:17px;padding:8px 18px;"><span class="dot"></span><span>${escapeHtml(style.name)}</span></div>
          <span style="font-family:${MONO_FONT_STACK};font-size:16px;color:${style.textMuted};font-weight:700;">style: "${escapeHtml(style.id)}"</span>
        </div>
        <span style="font-size:16px;color:${style.textMuted};font-weight:600;">${escapeHtml(style.tagline.split('，')[0])}</span>
      </div>

      <div style="position:relative;display:flex;align-items:center;justify-content:center;height:490px;perspective:1600px;">
        <div class="frame" style="width:820px;transform:translateX(-64px) rotateY(7deg) rotateX(3deg);">
          <div class="chrome" style="height:36px;">
            <div class="dots">
              <span class="cdot" style="background:#FB7185;width:10px;height:10px;"></span>
              <span class="cdot" style="background:#FBBF24;width:10px;height:10px;"></span>
              <span class="cdot" style="background:#34D399;width:10px;height:10px;"></span>
            </div>
            <div class="url-text" style="font-size:12px;">${host}</div>
            <div style="width:30px"></div>
          </div>
          <div style="height:430px;overflow:hidden;">
            <img src="${assets.desktopUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>

        <div style="position:absolute;right:82px;bottom:8px;width:220px;height:445px;border-radius:36px;background:#141417;padding:9px;border:2px solid #2E2E36;box-shadow:0 28px 60px rgba(0,0,0,0.4);transform:rotateY(-8deg);">
          <div style="position:relative;width:100%;height:100%;border-radius:28px;overflow:hidden;background:${style.pageBg};">
            <div style="position:absolute;top:8px;left:50%;transform:translateX(-50%);width:64px;height:15px;border-radius:999px;background:#09090B;z-index:5;"></div>
            <img src="${assets.mobileUri}" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;font-size:17px;color:${style.textMuted};font-weight:600;">
        <span>同构图实拍渲染 · 16:9 电影片 + 9:16 竖屏 + 小红书 3:4 套图</span>
        <span style="font-family:${MONO_FONT_STACK};font-weight:800;color:${style.textPrimary};">yiyu-motion-launch v3</span>
      </div>
    </div>`,
  });
}

async function renderHtmlToImage(browser, html, width, height, outPath, type = 'png') {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.screenshot({
    path: outPath,
    type,
    ...(type === 'jpeg' ? { quality: 88 } : {}),
  });
  await page.close();
}

async function renderQaGrid(browser, cardPaths, outPath) {
  const uris = cardPaths.map((p) => fileToDataUri(p));
  const html = `<!doctype html><html><body style="margin:0;background:#18181B;padding:28px;font-family:${CJK_FONT_STACK};">
    <div style="display:grid;grid-template-columns:repeat(2, 1fr);gap:24px;width:1280px;">
      ${uris
        .map(
          (uri, idx) => `<div style="border-radius:14px;overflow:hidden;border:2px solid #3F3F46;background:#09090B;">
            <img src="${uri}" style="width:100%;display:block;" />
            <div style="padding:10px 14px;color:#E4E4E7;font-size:15px;font-family:${MONO_FONT_STACK};">Card 0${idx + 1} · 1242×1656 (3:4)</div>
          </div>`
        )
        .join('')}
    </div>
  </body></html>`;
  const page = await browser.newPage({ viewport: { width: 1336, height: 1800 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  const box = await page.locator('body > div').boundingBox();
  await page.screenshot({ path: outPath, type: 'jpeg', quality: 90, ...(box ? { clip: box } : {}) });
  await page.close();
}

async function main() {
  const args = parseArgs(process.argv);
  const configPath = path.resolve(args.config);
  const launch = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const outDir = path.resolve(args.outDir);
  const manifestPath = path.join(outDir, '_captures', 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing captures manifest at ${manifestPath}; run capture-assets.mjs first.`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const assets = {
    beforeUri: fileToDataUri(manifest.files.before),
    afterUri: fileToDataUri(manifest.files.after),
    desktopUri: fileToDataUri(manifest.files.heroDesktop),
    secondaryUri: fileToDataUri(manifest.files.secondaryDesktop || manifest.files.heroDesktop),
    mobileUri: fileToDataUri(manifest.files.mobile),
  };

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ headless: true });

  try {
    if (args.benchmarkStyles) {
      const sampleDir = path.resolve(__dirname, '../references/samples');
      fs.mkdirSync(sampleDir, { recursive: true });
      const sampleNames = [
        ['editorial-paper', 'style-0-editorial-paper.jpg'],
        ['obsidian-keynote', 'style-1-obsidian-keynote.jpg'],
        ['swiss-bento', 'style-2-swiss-bento.jpg'],
      ];
      const generated = [];
      for (const [id, filename] of sampleNames) {
        const dest = path.join(sampleDir, filename);
        const html = buildBenchmarkCard(launch, CRAFT_STYLES[id], assets);
        await renderHtmlToImage(browser, html, 1280, 720, dest, 'jpeg');
        generated.push({ style: id, path: dest, sizeKB: Math.round(fs.statSync(dest).size / 1024) });
      }
      console.log(JSON.stringify({ benchmarkStyles: generated }, null, 2));
      return;
    }

    const style = getCraftStyle(args.style || launch.style || 'editorial-paper');
    const postersDir = path.join(outDir, 'posters');
    fs.mkdirSync(postersDir, { recursive: true });

    const c1 = path.join(postersDir, '01-cover.png');
    const c2 = path.join(postersDir, '02-before-after.png');
    const c3 = path.join(postersDir, '03-features.png');
    const c4 = path.join(postersDir, '04-cta.png');
    const og = path.join(postersDir, 'og-card-1200x630.png');
    const qa = path.join(postersDir, '_qa_grid.jpg');

    await renderHtmlToImage(browser, buildCoverCard(launch, style, assets), 1242, 1656, c1, 'png');
    await renderHtmlToImage(browser, buildCompareCard(launch, style, assets), 1242, 1656, c2, 'png');
    await renderHtmlToImage(browser, buildFeaturesCard(launch, style, assets), 1242, 1656, c3, 'png');
    await renderHtmlToImage(browser, buildCtaCard(launch, style), 1242, 1656, c4, 'png');
    await renderHtmlToImage(browser, buildOgCard(launch, style, assets), 1200, 630, og, 'png');
    await renderQaGrid(browser, [c1, c2, c3, c4], qa);

    console.log(
      JSON.stringify(
        {
          style: style.id,
          postersDir,
          cards: [c1, c2, c3, c4],
          ogCard: og,
          qaGrid: qa,
        },
        null,
        2
      )
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
