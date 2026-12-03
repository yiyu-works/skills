#!/usr/bin/env node
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, resolveFfmpeg } from './_runtime.mjs';
import { CJK_FONT_STACK, MONO_FONT_STACK, escapeHtml, fileToDataUri, getCraftStyle } from './_styles.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOTAL_DURATION_SEC = 17.6;

function parseArgs(argv) {
  const args = {
    config: '',
    outDir: '',
    formats: ['16:9', '9:16', 'gif'],
    fps: 30,
    style: '',
    bgm: '',
    voiceover: '',
    voDelayMs: 0,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--out-dir') args.outDir = argv[++i];
    else if (a === '--formats') args.formats = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--fps') args.fps = Number(argv[++i]);
    else if (a === '--style') args.style = argv[++i];
    else if (a === '--bgm') args.bgm = argv[++i];
    else if (a === '--voiceover') args.voiceover = argv[++i];
    else if (a === '--vo-delay-ms') args.voDelayMs = Number(argv[++i]);
    else if (!args.config) args.config = a;
  }
  if (!args.config || !args.outDir) {
    console.error('Usage: node render-cinema.mjs <launch.json> --out-dir <dir> [--formats 16:9,9:16,gif] [--fps 30] [--style <id>]');
    process.exit(1);
  }
  return args;
}

function buildAudioCues() {
  return [
    { at: 0.15, type: 'whoosh', pan: 0 },
    { at: 0.55, type: 'pop', pan: -0.2 },
    { at: 2.35, type: 'whoosh', pan: -0.3 },
    { at: 3.15, type: 'click', pan: -0.1 },
    { at: 3.85, type: 'pop', pan: -0.35 },
    { at: 4.45, type: 'pop', pan: 0.35 },
    { at: 5.05, type: 'pop', pan: -0.25 },
    { at: 5.65, type: 'pop', pan: 0.25 },
    { at: 6.75, type: 'whoosh', pan: 0.3 },
    { at: 7.55, type: 'pop', pan: 0.3 },
    { at: 8.65, type: 'click', pan: 0.15 },
    { at: 10.1, type: 'click', pan: -0.1 },
    { at: 11.75, type: 'whoosh', pan: 0 },
    { at: 12.25, type: 'type', count: 10, stepSec: 0.085, pan: -0.1 },
    { at: 13.35, type: 'pop', pan: 0.25 },
    { at: 15.15, type: 'whoosh', pan: 0 },
    { at: 15.35, type: 'chime', pan: 0 },
  ];
}

function buildCinemaHtml({ launch, style, assets, isVertical }) {
  const W = isVertical ? 1080 : 1920;
  const H = isVertical ? 1920 : 1080;

  const hook = launch.hook || {};
  const compare = launch.compare || {};
  const showcase = launch.showcase || {};
  const install = launch.install || {};
  const endCard = launch.endCard || {};

  const callouts = (compare.callouts || [
    '01 去紫蓝霓虹渐变',
    '02 1px 细边框代光晕',
    '03 克制主次按钮层级',
    '04 桌面 + 手机双端齐整',
  ]).slice(0, 4);

  const captions = launch.captions || {
    act1: hook.subtitle || '丢给 Agent 一个网址，3 分钟导出全套上线宣发资产',
    act2: 'Before → After：只改 4 处细节，摆脱廉价 AI 模板感',
    act3: '真实桌面交互台 + 390px 手机适配同步出镜',
    act4: '一条命令生成：16:9 / 9:16 短片 + 小红书 3:4 套图',
    act5: '',
  };

  const fanCards = launch.deliverables || [
    { badge: 'MODE A', title: '16:9 电影发布片', sub: 'X / B站 / Product Hunt' },
    { badge: 'MODE B', title: '9:16 竖屏短片', sub: '小红书 / 抖音（18% 安全区）' },
    { badge: 'MODE C', title: '3:4 高清套图 × 4', sub: '含封面 + 对比 + 拆解 + CTA' },
  ];

  const hostLabel = escapeHtml(launch.displayUrl || 'yiyuworks.com');
  const installCmd = String(install.command || 'npx skills add yiyu-works/skills');

  const safeBottom = isVertical ? 360 : 48;
  const stageTop = isVertical ? 310 : 112;
  const stageH = isVertical ? 1060 : 790;
  const frameW = isVertical ? 960 : 1360;
  const frameH = Math.round(frameW * 0.625);

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${W}px;
    height: ${H}px;
    overflow: hidden;
    background: ${style.stageCssBg};
    background-size: ${style.bgSize};
    color: ${style.textPrimary};
    font-family: ${CJK_FONT_STACK};
    -webkit-font-smoothing: antialiased;
  }
  .root {
    position: relative;
    width: ${W}px;
    height: ${H}px;
    overflow: hidden;
  }
  .top-bar {
    position: absolute;
    top: ${isVertical ? 76 : 36}px;
    left: ${isVertical ? 56 : 72}px;
    right: ${isVertical ? 56 : 72}px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    z-index: 40;
  }
  .kicker-pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 9px 18px;
    border-radius: 999px;
    background: ${style.accentSoftBg};
    border: 1px solid ${style.accentBorder};
    color: ${style.accentSoftText};
    font-size: ${isVertical ? 22 : 18}px;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .kicker-dot {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: ${style.accent};
  }
  .top-host {
    font-family: ${MONO_FONT_STACK};
    font-size: ${isVertical ? 20 : 17}px;
    color: ${style.textMuted};
    font-weight: 600;
  }

  /* Act 1: Kinetic Hook */
  .act1 {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0 ${isVertical ? 72 : 180}px ${isVertical ? 140 : 40}px;
    text-align: center;
    z-index: 30;
  }
  .act1-badge {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 22px;
    border-radius: 999px;
    background: ${style.accentSoftBg};
    border: 1.5px solid ${style.accentBorder};
    color: ${style.accentSoftText};
    font-size: ${isVertical ? 26 : 22}px;
    font-weight: 700;
    margin-bottom: 28px;
  }
  .act1-title {
    font-size: ${isVertical ? 84 : 92}px;
    font-weight: 900;
    line-height: 1.12;
    letter-spacing: -0.03em;
    margin-bottom: 24px;
  }
  .act1-sub {
    font-size: ${isVertical ? 34 : 32}px;
    color: ${style.textMuted};
    line-height: 1.5;
    max-width: ${isVertical ? 880 : 1120}px;
  }

  /* 3D Cinema Stage for Acts 2 & 3 */
  .stage-3d {
    position: absolute;
    top: ${stageTop}px;
    left: 0;
    width: ${W}px;
    height: ${stageH}px;
    display: flex;
    align-items: center;
    justify-content: center;
    perspective: 1800px;
    z-index: 20;
  }
  .browser-frame {
    position: relative;
    width: ${frameW}px;
    height: ${frameH + 46}px;
    border-radius: 22px;
    background: ${style.cardBg};
    border: 1.5px solid ${style.chromeBorder};
    box-shadow: ${style.shadowStage};
    overflow: hidden;
    transform-style: preserve-3d;
  }
  .chrome {
    height: 46px;
    background: ${style.chromeBg};
    border-bottom: 1px solid ${style.chromeBorder};
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
  }
  .dots { display: flex; gap: 8px; }
  .dot { width: 12px; height: 12px; border-radius: 999px; }
  .url-chip {
    font-family: ${MONO_FONT_STACK};
    font-size: 14px;
    font-weight: 600;
    color: ${style.chromeTitleColor};
    padding: 4px 14px;
    border-radius: 8px;
    background: ${style.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(24,24,27,0.06)'};
  }
  .viewport {
    position: relative;
    width: ${frameW}px;
    height: ${frameH}px;
    overflow: hidden;
    background: ${style.pageBg};
  }
  .shot-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }
  .after-clip {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .wipe-line {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 4px;
    background: ${style.accentBright};
    box-shadow: 0 0 24px 6px ${style.wipeGlow};
    z-index: 15;
  }
  .wipe-tag-before, .wipe-tag-after {
    position: absolute;
    top: 20px;
    padding: 7px 16px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 800;
    font-family: ${MONO_FONT_STACK};
    z-index: 16;
  }
  .wipe-tag-before {
    right: 20px;
    background: rgba(88, 28, 135, 0.92);
    color: #F5F3FF;
    border: 1px solid rgba(196, 181, 253, 0.5);
  }
  .wipe-tag-after {
    left: 20px;
    background: ${style.pillBg};
    color: ${style.pillText};
    border: 1px solid ${style.accentBorder};
  }

  /* Callout Chips around Before/After */
  .callout-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 28;
  }
  .callout-chip {
    position: absolute;
    padding: ${isVertical ? '12px 20px' : '10px 16px'};
    border-radius: 14px;
    background: ${style.cardBg};
    border: 1.5px solid ${style.borderColor};
    box-shadow: ${style.shadowSoft};
    color: ${style.textPrimary};
    font-size: ${isVertical ? 23 : 18}px;
    font-weight: 700;
    white-space: nowrap;
  }

  /* Act 3 Floating iPhone Duo */
  .iphone-frame {
    position: absolute;
    width: ${isVertical ? 320 : 310}px;
    height: ${isVertical ? 650 : 630}px;
    border-radius: 44px;
    background: #141417;
    padding: 12px;
    border: 2px solid ${style.isDark ? '#3F3F46' : '#27272A'};
    box-shadow: 0 36px 80px rgba(0, 0, 0, 0.38);
    z-index: 26;
  }
  .iphone-screen {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 34px;
    overflow: hidden;
    background: ${style.pageBg};
  }
  .iphone-island {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    width: 88px;
    height: 22px;
    border-radius: 999px;
    background: #09090B;
    z-index: 10;
  }
  .iphone-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }

  /* Virtual macOS Cursor & Ripple */
  .cursor-el {
    position: absolute;
    width: 32px;
    height: 32px;
    z-index: 35;
    pointer-events: none;
    filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.28));
  }
  .ripple-el {
    position: absolute;
    width: 48px;
    height: 48px;
    border-radius: 999px;
    border: 3px solid ${style.accentBright};
    z-index: 34;
    pointer-events: none;
    transform: translate(-50%, -50%) scale(0.2);
    opacity: 0;
  }

  /* Act 4: Terminal + Fanned Cards */
  .act4 {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: ${isVertical ? '180px 56px 390px' : '90px 120px 140px'};
    gap: ${isVertical ? 40 : 44}px;
    z-index: 30;
  }
  .terminal {
    width: ${isVertical ? 960 : 1080}px;
    border-radius: 20px;
    background: #141418;
    border: 1.5px solid #2E2E36;
    box-shadow: ${style.shadowStage};
    overflow: hidden;
  }
  .term-head {
    height: 42px;
    background: #1D1D24;
    padding: 0 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid #2E2E36;
  }
  .term-body {
    padding: ${isVertical ? '28px 28px' : '30px 36px'};
    font-family: ${MONO_FONT_STACK};
    font-size: ${isVertical ? 26 : 28}px;
    color: #FAFAFA;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .term-prompt { color: #F59E0B; font-weight: 700; }
  .term-caret {
    display: inline-block;
    width: 12px;
    height: 28px;
    background: #F59E0B;
  }
  .fan-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: ${isVertical ? 18 : 28}px;
    width: ${isVertical ? 960 : 1240}px;
  }
  .fan-card {
    background: ${style.cardBg};
    border: 1.5px solid ${style.borderColor};
    border-radius: 20px;
    padding: ${isVertical ? '24px 18px' : '28px 28px'};
    box-shadow: ${style.shadowSoft};
  }
  .fan-badge {
    display: inline-block;
    font-family: ${MONO_FONT_STACK};
    font-size: ${isVertical ? 15 : 15}px;
    font-weight: 800;
    padding: 5px 12px;
    border-radius: 8px;
    background: ${style.accentSoftBg};
    color: ${style.accentSoftText};
    margin-bottom: 14px;
  }
  .fan-title {
    font-size: ${isVertical ? 25 : 26}px;
    font-weight: 800;
    margin-bottom: 8px;
  }
  .fan-sub {
    font-size: ${isVertical ? 18 : 18}px;
    color: ${style.textMuted};
    line-height: 1.45;
  }

  /* Act 5: Editorial End-Card */
  .act5 {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0 72px ${isVertical ? 220 : 40}px;
    text-align: center;
    z-index: 32;
  }
  .end-badge {
    padding: 10px 22px;
    border-radius: 999px;
    background: ${style.accentSoftBg};
    border: 1.5px solid ${style.accentBorder};
    color: ${style.accentSoftText};
    font-size: ${isVertical ? 24 : 20}px;
    font-weight: 700;
    margin-bottom: 26px;
  }
  .end-headline {
    font-size: ${isVertical ? 88 : 96}px;
    font-weight: 900;
    letter-spacing: -0.03em;
    line-height: 1.1;
    margin-bottom: 22px;
  }
  .end-brand {
    font-size: ${isVertical ? 32 : 30}px;
    color: ${style.textMuted};
    margin-bottom: 34px;
  }
  .end-url {
    font-family: ${MONO_FONT_STACK};
    font-size: ${isVertical ? 32 : 28}px;
    font-weight: 700;
    padding: 16px 38px;
    border-radius: 999px;
    background: ${style.pillBg};
    color: ${style.pillText};
    box-shadow: ${style.shadowSoft};
  }

  /* Bottom Caption Pill (Above 18% safe zone on 9:16!) */
  .caption-wrap {
    position: absolute;
    left: 0;
    right: 0;
    bottom: ${safeBottom}px;
    display: flex;
    justify-content: center;
    padding: 0 44px;
    z-index: 45;
    pointer-events: none;
  }
  .caption-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: ${isVertical ? '16px 30px' : '14px 28px'};
    border-radius: 999px;
    background: rgba(24, 24, 27, 0.92);
    color: #FAFAFA;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.28);
    font-size: ${isVertical ? 26 : 24}px;
    font-weight: 700;
    max-width: ${isVertical ? 960 : 1200}px;
    text-align: center;
  }
  .caption-dot {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: ${style.accentBright};
    flex-shrink: 0;
  }

  /* Subtle top timeline progress */
  .progress-track {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 5px;
    background: ${style.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,27,0.08)'};
    z-index: 50;
  }
  .progress-fill {
    height: 100%;
    width: 0%;
    background: ${style.accentBright};
  }
</style>
</head>
<body>
<div class="root">
  <div class="progress-track"><div id="progressFill" class="progress-fill"></div></div>

  <div id="topBar" class="top-bar">
    <div class="kicker-pill"><span class="kicker-dot"></span><span>${escapeHtml(hook.badge || 'YIYU LAUNCH STUDIO')}</span></div>
    <div class="top-host">${hostLabel}</div>
  </div>

  <!-- Act 1 -->
  <div id="act1" class="act1">
    <div class="act1-badge">${escapeHtml(hook.badge || 'AI 产品上线工坊')}</div>
    <h1 class="act1-title">${escapeHtml(hook.title || '一个网址，生成全套上线大片')}</h1>
    <p class="act1-sub">${escapeHtml(hook.subtitle || '3D 视效发布片 + 4 张小红书 3:4 标注套图 + 立体声配乐')}</p>
  </div>

  <!-- Acts 2 & 3 3D Stage -->
  <div id="stage3d" class="stage-3d">
    <div id="browserFrame" class="browser-frame">
      <div class="chrome">
        <div class="dots">
          <span class="dot" style="background:#FB7185"></span>
          <span class="dot" style="background:#FBBF24"></span>
          <span class="dot" style="background:#34D399"></span>
        </div>
        <div id="urlChip" class="url-chip">${hostLabel}</div>
        <div style="width:48px"></div>
      </div>
      <div class="viewport">
        <!-- Before/After Wipe Layers (Act 2) -->
        <div id="compareGroup" style="position:absolute;inset:0;">
          <img class="shot-img" src="${assets.beforeUri}" alt="before" />
          <div class="wipe-tag-before">BEFORE · AI 默认模板</div>
          <div id="afterClip" class="after-clip">
            <img class="shot-img" src="${assets.afterUri}" alt="after" />
            <div class="wipe-tag-after">AFTER · ${escapeHtml(style.id)}</div>
          </div>
          <div id="wipeLine" class="wipe-line"></div>
        </div>

        <!-- Desktop Feature Layer (Act 3) -->
        <div id="desktopGroup" style="position:absolute;inset:0;opacity:0;">
          <img id="desktopImg" class="shot-img" src="${assets.secondaryUri}" alt="desktop showcase" />
        </div>
      </div>
    </div>

    <!-- Callout Pills for Act 2 -->
    <div id="calloutLayer" class="callout-layer">
      <div id="c0" class="callout-chip" style="left:${isVertical ? 54 : 32}px;top:${isVertical ? 40 : 120}px;">${escapeHtml(callouts[0])}</div>
      <div id="c1" class="callout-chip" style="right:${isVertical ? 54 : 32}px;top:${isVertical ? 40 : 120}px;">${escapeHtml(callouts[1])}</div>
      <div id="c2" class="callout-chip" style="left:${isVertical ? 54 : 32}px;bottom:${isVertical ? 44 : 150}px;">${escapeHtml(callouts[2])}</div>
      <div id="c3" class="callout-chip" style="right:${isVertical ? 54 : 32}px;bottom:${isVertical ? 44 : 150}px;">${escapeHtml(callouts[3])}</div>
    </div>

    <!-- Floating iPhone Duo (Act 3) -->
    <div id="iphoneFrame" class="iphone-frame" style="right:${isVertical ? 56 : 120}px;bottom:${isVertical ? 26 : 16}px;">
      <div class="iphone-screen">
        <div class="iphone-island"></div>
        <img id="mobileImg" class="iphone-img" src="${assets.mobileUri}" alt="mobile showcase" />
      </div>
    </div>

    <!-- Virtual Cursor & Click Ripple -->
    <svg id="cursorEl" class="cursor-el" viewBox="0 0 28 28">
      <path d="M4 3L22 14L13.5 16.5L18 24.5L14.5 26.2L10 18.2L4 23V3Z" fill="#18181B" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
    </svg>
    <div id="rippleEl" class="ripple-el"></div>
  </div>

  <!-- Act 4: Install Terminal + Fanned Deliverable Cards -->
  <div id="act4" class="act4">
    <div id="terminalBox" class="terminal">
      <div class="term-head">
        <div class="dots">
          <span class="dot" style="background:#FB7185"></span>
          <span class="dot" style="background:#FBBF24"></span>
          <span class="dot" style="background:#34D399"></span>
        </div>
        <div style="font-family:${MONO_FONT_STACK};font-size:13px;color:#A1A1AA;">zsh — one command install</div>
        <div style="width:40px"></div>
      </div>
      <div class="term-body">
        <span class="term-prompt">$</span>
        <span id="typedCmd"></span><span id="termCaret" class="term-caret"></span>
      </div>
    </div>

    <div class="fan-row">
      <div id="fan0" class="fan-card">
        <span class="fan-badge">${escapeHtml(fanCards[0].badge)}</span>
        <div class="fan-title">${escapeHtml(fanCards[0].title)}</div>
        <div class="fan-sub">${escapeHtml(fanCards[0].sub)}</div>
      </div>
      <div id="fan1" class="fan-card">
        <span class="fan-badge">${escapeHtml(fanCards[1].badge)}</span>
        <div class="fan-title">${escapeHtml(fanCards[1].title)}</div>
        <div class="fan-sub">${escapeHtml(fanCards[1].sub)}</div>
      </div>
      <div id="fan2" class="fan-card">
        <span class="fan-badge">${escapeHtml(fanCards[2].badge)}</span>
        <div class="fan-title">${escapeHtml(fanCards[2].title)}</div>
        <div class="fan-sub">${escapeHtml(fanCards[2].sub)}</div>
      </div>
    </div>
  </div>

  <!-- Act 5: End-Card -->
  <div id="act5" class="act5">
    <div class="end-badge">${escapeHtml(endCard.badge || 'YIYU® · 一鱼实战')}</div>
    <div class="end-headline">${escapeHtml(endCard.headline || 'Build better products.')}</div>
    <div class="end-brand">${escapeHtml(endCard.brand || '开源 Skills × 在线实验室 × 实战手册')}</div>
    <div class="end-url">${escapeHtml(endCard.url || 'yiyuworks.com')}</div>
  </div>

  <!-- Caption Pill -->
  <div id="captionWrap" class="caption-wrap">
    <div class="caption-pill">
      <span class="caption-dot"></span>
      <span id="captionText"></span>
    </div>
  </div>
</div>

<script>
(() => {
  const TOTAL = ${TOTAL_DURATION_SEC};
  const FULL_CMD = ${JSON.stringify(installCmd)};
  const CAPS = ${JSON.stringify(captions)};
  const IS_V = ${isVertical ? 'true' : 'false'};
  const HOST = ${JSON.stringify(launch.displayUrl || 'yiyuworks.com')};
  const SEC_HOST = ${JSON.stringify(showcase.secondaryDisplayUrl || launch.displayUrl || 'ui.yiyuworks.com')};

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const easeInOut = (t) => {
    const x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const windowFade = (t, start, end, fade = 0.28) => {
    if (t < start || t > end) return 0;
    const fin = clamp01((t - start) / fade);
    const fout = clamp01((end - t) / fade);
    return Math.min(fin, fout);
  };

  const el = (id) => document.getElementById(id);

  window.__CINEMA__ = {
    seek(t) {
      el('progressFill').style.width = ((t / TOTAL) * 100).toFixed(3) + '%';

      // Top bar fades out during Act 1 and Act 5
      const topVis = clamp01(Math.max(windowFade(t, 2.3, 15.1, 0.35), 0));
      el('topBar').style.opacity = topVis.toFixed(3);

      // Act 1 (0.0 - 2.4s)
      const a1Op = windowFade(t, 0, 2.45, 0.3);
      const a1P = easeOutCubic(t / 1.1);
      el('act1').style.opacity = a1Op.toFixed(3);
      el('act1').style.transform = 'translateY(' + lerp(28, 0, a1P).toFixed(1) + 'px) scale(' + lerp(0.96, 1, a1P).toFixed(3) + ')';

      // Stage 3D (2.35 - 11.9s)
      const stageOp = windowFade(t, 2.35, 11.9, 0.32);
      el('stage3d').style.opacity = stageOp.toFixed(3);

      const inAct2 = t < 6.95;
      if (inAct2) {
        const u = clamp01((t - 2.4) / 4.55);
        const rotY = lerp(-7, 5, easeInOut(u));
        const rotX = lerp(5, 2, easeInOut(u));
        const sc = IS_V ? lerp(0.92, 0.99, easeOutCubic(u * 1.4)) : lerp(0.84, 0.90, easeOutCubic(u * 1.4));
        el('browserFrame').style.transform =
          'translateX(0px) rotateY(' + rotY.toFixed(2) + 'deg) rotateX(' + rotX.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        el('urlChip').textContent = HOST + ' · Before vs After';

        // Wipe curtain from 22% -> 76% revealing crisp AFTER on left over BEFORE on right
        const wipePct = lerp(22, 76, easeInOut(clamp01((t - 2.75) / 2.95)));
        el('compareGroup').style.opacity = '1';
        el('desktopGroup').style.opacity = '0';
        el('afterClip').style.clipPath = 'inset(0 ' + (100 - wipePct).toFixed(2) + '% 0 0)';
        el('wipeLine').style.left = wipePct.toFixed(2) + '%';

        // 4 floating callouts pop in sequentially and stay crisp until Act 2 ends
        const cTimes = [3.2, 3.8, 4.4, 5.0];
        cTimes.forEach((ct, idx) => {
          const p = easeOutCubic((t - ct) / 0.35);
          const chip = el('c' + idx);
          chip.style.opacity = clamp01(p).toFixed(3);
          chip.style.transform = 'translateY(' + lerp(14, 0, p).toFixed(1) + 'px) scale(' + lerp(0.92, 1, p).toFixed(3) + ')';
        });
        el('calloutLayer').style.opacity = windowFade(t, 3.15, 6.94, 0.18).toFixed(3);
        el('iphoneFrame').style.opacity = '0';
        el('cursorEl').style.opacity = '0';
        el('rippleEl').style.opacity = '0';
      } else {
        // Act 3 (6.95 - 11.85s): Desktop + Floating iPhone Duo
        const u = clamp01((t - 6.95) / 4.9);
        const shiftX = IS_V ? 0 : lerp(-70, -105, easeInOut(u));
        const rotY = lerp(5, 10, easeInOut(u));
        const rotX = lerp(3, 5, easeInOut(u));
        const sc = IS_V ? lerp(0.92, 0.96, easeOutCubic(u)) : lerp(0.84, 0.87, easeOutCubic(u));

        el('browserFrame').style.transform =
          'translateX(' + shiftX.toFixed(1) + 'px) rotateY(' + rotY.toFixed(2) + 'deg) rotateX(' + rotX.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        el('urlChip').textContent = SEC_HOST;
        el('compareGroup').style.opacity = '0';
        el('desktopGroup').style.opacity = '1';
        el('calloutLayer').style.opacity = '0';

        // Subtle zoom pan on secondary desktop image
        const imgScale = lerp(1.0, 1.07, easeInOut(u));
        el('desktopImg').style.transform = 'scale(' + imgScale.toFixed(3) + ')';

        // Floating iPhone entrance
        const mobIn = easeOutCubic((t - 7.35) / 0.65);
        el('iphoneFrame').style.opacity = clamp01(mobIn).toFixed(3);
        el('iphoneFrame').style.transform =
          'translateY(' + lerp(80, 0, mobIn).toFixed(1) + 'px) rotateY(-8deg) rotateX(3deg)';

        // Virtual cursor curve + click ripple at 8.65s & 10.1s
        const cOp = windowFade(t, 7.6, 11.5, 0.25);
        const cx = lerp(IS_V ? 260 : 420, IS_V ? 640 : 940, easeInOut(clamp01((t - 7.7) / 2.2)));
        const cy = lerp(IS_V ? 420 : 320, IS_V ? 600 : 450, easeInOut(clamp01((t - 7.7) / 2.2)));
        el('cursorEl').style.opacity = cOp.toFixed(3);
        el('cursorEl').style.left = cx.toFixed(1) + 'px';
        el('cursorEl').style.top = cy.toFixed(1) + 'px';

        // Ripple at t=8.65..9.25 or t=10.1..10.7
        let rProg = -1;
        let rx = cx;
        let ry = cy;
        if (t >= 8.65 && t <= 9.25) rProg = (t - 8.65) / 0.6;
        else if (t >= 10.1 && t <= 10.7) rProg = (t - 10.1) / 0.6;

        if (rProg >= 0) {
          el('rippleEl').style.left = (rx + 6).toFixed(1) + 'px';
          el('rippleEl').style.top = (ry + 6).toFixed(1) + 'px';
          el('rippleEl').style.opacity = (1 - rProg).toFixed(3);
          el('rippleEl').style.transform = 'translate(-50%, -50%) scale(' + lerp(0.3, 1.9, easeOutCubic(rProg)).toFixed(2) + ')';
        } else {
          el('rippleEl').style.opacity = '0';
        }
      }

      // Act 4 (11.8 - 15.2s): Terminal typing + 3 Fanned Deliverable Cards
      const a4Op = windowFade(t, 11.8, 15.25, 0.28);
      el('act4').style.opacity = a4Op.toFixed(3);
      if (a4Op > 0) {
        const typeFrac = clamp01((t - 12.15) / 1.05);
        const chars = Math.round(FULL_CMD.length * typeFrac);
        el('typedCmd').textContent = FULL_CMD.slice(0, chars);
        el('termCaret').style.opacity = Math.floor(t * 3) % 2 === 0 ? '1' : '0.2';

        const termIn = easeOutCubic((t - 11.85) / 0.45);
        el('terminalBox').style.transform = 'translateY(' + lerp(24, 0, termIn).toFixed(1) + 'px)';

        [0, 1, 2].forEach((idx) => {
          const p = easeOutCubic((t - (13.2 + idx * 0.18)) / 0.45);
          const card = el('fan' + idx);
          const tilt = idx === 0 ? -2.2 : idx === 2 ? 2.2 : 0;
          card.style.opacity = clamp01(p).toFixed(3);
          card.style.transform =
            'translateY(' + lerp(36, 0, p).toFixed(1) + 'px) rotate(' + (tilt * p).toFixed(2) + 'deg) scale(' + lerp(0.94, 1, p).toFixed(3) + ')';
        });
      }

      // Act 5 (15.2 - 17.6s): End-Card
      const a5Op = windowFade(t, 15.2, TOTAL + 0.5, 0.35);
      const a5In = easeOutCubic((t - 15.2) / 0.55);
      el('act5').style.opacity = a5Op.toFixed(3);
      el('act5').style.transform = 'scale(' + lerp(0.95, 1, a5In).toFixed(3) + ')';

      // Caption Pill selection by Act
      let cap = '';
      if (t >= 0.2 && t < 2.35) cap = CAPS.act1;
      else if (t >= 2.5 && t < 6.9) cap = CAPS.act2;
      else if (t >= 7.05 && t < 11.75) cap = CAPS.act3;
      else if (t >= 11.95 && t < 15.05) cap = CAPS.act4;

      if (cap) {
        el('captionWrap').style.opacity = '1';
        el('captionText').textContent = cap;
      } else {
        el('captionWrap').style.opacity = '0';
      }
    }
  };
})();
</script>
</body>
</html>`;
}

async function renderFormat({ browser, html, width, height, fps, audioPath, outMp4, ffmpeg }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts?.ready).catch(() => {});

  const totalFrames = Math.round(TOTAL_DURATION_SEC * fps);
  const ffArgs = [
    '-y',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-r',
    String(fps),
    '-i',
    'pipe:0',
    '-i',
    audioPath,
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '19',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-shortest',
    '-movflags',
    '+faststart',
    outMp4,
  ];

  const ff = spawn(ffmpeg, ffArgs, { stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = '';
  ff.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  const closedPromise = new Promise((resolve, reject) => {
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-1500)}`));
    });
  });

  for (let frame = 0; frame < totalFrames; frame += 1) {
    const tSec = frame / fps;
    await page.evaluate((t) => window.__CINEMA__.seek(t), tSec);
    const jpegBuf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(jpegBuf)) {
      await new Promise((resolve) => ff.stdin.once('drain', resolve));
    }
  }

  ff.stdin.end();
  await closedPromise;
  await page.close();
}

function mixExternalAudio(ffmpeg, synthWavPath, bgmPath, voicePath, durationSec, finalWavPath, voDelayMs = 0) {
  if (!bgmPath && !voicePath) return synthWavPath;

  const args = ['-y', '-i', synthWavPath];
  const filters = [];
  let idx = 1;
  const hasVoice = Boolean(voicePath && fs.existsSync(voicePath));

  if (bgmPath && fs.existsSync(bgmPath)) {
    args.push('-stream_loop', '-1', '-i', bgmPath);
    filters.push(`[0:a]volume=${hasVoice ? '0.35' : '0.55'}[sfx]`);
    filters.push(`[${idx}:a]atrim=0:${durationSec},afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, durationSec - 1.2)}:d=1.2,volume=${hasVoice ? '0.20' : '0.35'}[bgm]`);
    idx += 1;
  } else {
    filters.push(`[0:a]volume=${hasVoice ? '0.36' : '1.0'}[sfx]`);
  }

  const mixInputs = bgmPath ? '[sfx][bgm]' : '[sfx]';
  if (hasVoice) {
    args.push('-i', voicePath);
    const delayPart = voDelayMs > 0 ? `adelay=${voDelayMs}|${voDelayMs},` : '';
    filters.push(`[${idx}:a]${delayPart}volume=1.35[vo]`);
    filters.push(`${mixInputs}[vo]amix=inputs=${bgmPath ? 3 : 2}:duration=first:normalize=0,alimiter=limit=0.95[outa]`);
  } else if (bgmPath) {
    filters.push(`${mixInputs}amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[outa]`);
  } else {
    filters.push(`[sfx]anull[outa]`);
  }

  args.push('-filter_complex', filters.join(';'), '-map', '[outa]', '-t', String(durationSec), finalWavPath);
  execFileSync(ffmpeg, args, { stdio: 'pipe' });
  return finalWavPath;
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

  const style = getCraftStyle(args.style || launch.style || 'editorial-paper');
  const name = launch.name || 'launch-studio';
  const assets = {
    beforeUri: fileToDataUri(manifest.files.before),
    afterUri: fileToDataUri(manifest.files.after),
    desktopUri: fileToDataUri(manifest.files.heroDesktop),
    secondaryUri: fileToDataUri(manifest.files.secondaryDesktop || manifest.files.heroDesktop),
    mobileUri: fileToDataUri(manifest.files.mobile),
  };

  const { ffmpeg } = resolveFfmpeg();
  const { chromium } = loadPlaywright();

  // 1. Synthesize stereo audio timeline
  const cuesPath = path.join(outDir, '_captures', 'cues.json');
  const synthWav = path.join(outDir, '_captures', 'cinema-audio.wav');
  fs.writeFileSync(cuesPath, JSON.stringify(buildAudioCues(), null, 2));
  execFileSync(process.execPath, [
    path.join(__dirname, 'synth-audio.mjs'),
    '--duration',
    String(TOTAL_DURATION_SEC),
    '--cues',
    cuesPath,
    '--mood',
    style.mood,
    '--out',
    synthWav,
  ]);

  const finalAudio = mixExternalAudio(
    ffmpeg,
    synthWav,
    args.bgm ? path.resolve(args.bgm) : '',
    args.voiceover ? path.resolve(args.voiceover) : '',
    TOTAL_DURATION_SEC,
    path.join(outDir, '_captures', 'cinema-mixed.wav'),
    args.voDelayMs
  );

  const browser = await chromium.launch({ headless: true });
  const results = { name, style: style.id, durationSec: TOTAL_DURATION_SEC, outputs: {} };

  try {
    if (args.formats.includes('16:9')) {
      const html = buildCinemaHtml({ launch, style, assets, isVertical: false });
      const outMp4 = path.join(outDir, `${name}-16x9.mp4`);
      await renderFormat({
        browser,
        html,
        width: 1920,
        height: 1080,
        fps: args.fps,
        audioPath: finalAudio,
        outMp4,
        ffmpeg,
      });
      results.outputs['16:9'] = {
        path: outMp4,
        sizeKB: Math.round(fs.statSync(outMp4).size / 1024),
      };
    }

    if (args.formats.includes('9:16')) {
      const html = buildCinemaHtml({ launch, style, assets, isVertical: true });
      const outMp4 = path.join(outDir, `${name}-9x16.mp4`);
      await renderFormat({
        browser,
        html,
        width: 1080,
        height: 1920,
        fps: args.fps,
        audioPath: finalAudio,
        outMp4,
        ffmpeg,
      });
      results.outputs['9:16'] = {
        path: outMp4,
        sizeKB: Math.round(fs.statSync(outMp4).size / 1024),
      };
    }

    if (args.formats.includes('gif') && results.outputs['16:9']) {
      const outGif = path.join(outDir, `${name}-preview.gif`);
      const srcMp4 = results.outputs['16:9'].path;
      execFileSync(ffmpeg, [
        '-y',
        '-i',
        srcMp4,
        '-vf',
        'fps=15,scale=800:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3',
        outGif,
      ], { stdio: 'pipe' });
      results.outputs.gif = {
        path: outGif,
        sizeKB: Math.round(fs.statSync(outGif).size / 1024),
      };
    }
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
