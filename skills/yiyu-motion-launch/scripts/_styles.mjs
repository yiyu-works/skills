import fs from 'node:fs';
import path from 'node:path';

export const CRAFT_STYLES = {
  'editorial-paper': {
    id: 'editorial-paper',
    name: '暖白方格纸 · 编辑部质感',
    shortName: 'editorial-paper',
    tagline: '温润纸感底色 + 1px 建筑细线 + 琥珀高光点缀，适合独立产品、效率工具与 AI 应用。',
    isDark: false,
    pageBg: '#FCFBF7',
    stageCssBg:
      'radial-gradient(ellipse 85% 60% at 50% 0%, rgba(251, 191, 36, 0.16), transparent 62%), linear-gradient(to right, rgba(24, 24, 27, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(24, 24, 27, 0.045) 1px, transparent 1px), #FCFBF7',
    bgSize: '100% 100%, 36px 36px, 36px 36px, 100% 100%',
    cardBg: '#FFFFFF',
    cardAltBg: '#F7F4EB',
    chromeBg: '#F4F1E8',
    chromeBorder: '#E4DFD3',
    chromeTitleColor: '#52525B',
    borderColor: '#E4E4E7',
    textPrimary: '#18181B',
    textMuted: '#52525B',
    textSoft: '#71717A',
    accent: '#D97706',
    accentBright: '#F59E0B',
    accentSoftBg: '#FEF3C7',
    accentSoftText: '#92400E',
    accentBorder: '#FCD34D',
    pillBg: '#18181B',
    pillText: '#FCFBF7',
    shadowStage: '0 36px 90px rgba(24, 24, 27, 0.16), 0 8px 24px rgba(24, 24, 27, 0.07)',
    shadowSoft: '0 14px 36px rgba(24, 24, 27, 0.08)',
    wipeGlow: 'rgba(245, 158, 11, 0.72)',
    mood: 'editorial',
  },
  'obsidian-keynote': {
    id: 'obsidian-keynote',
    name: '黑曜石舞台 · Keynote 电影感',
    shortName: 'obsidian-keynote',
    tagline: '深炭黑影棚 + 琥珀金属边缘光 + 暗色玻璃浏览器框，适合硬核开发工具与高客单 SaaS。',
    isDark: true,
    pageBg: '#09090B',
    stageCssBg:
      'radial-gradient(ellipse 75% 55% at 50% 8%, rgba(226, 168, 86, 0.16), transparent 60%), radial-gradient(ellipse 60% 45% at 85% 90%, rgba(99, 102, 241, 0.12), transparent 65%), linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px), #09090B',
    bgSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px, 100% 100%',
    cardBg: '#141418',
    cardAltBg: '#1C1C22',
    chromeBg: '#1B1B20',
    chromeBorder: '#2E2E36',
    chromeTitleColor: '#A1A1AA',
    borderColor: '#27272A',
    textPrimary: '#FAFAFA',
    textMuted: '#A1A1AA',
    textSoft: '#71717A',
    accent: '#E2A856',
    accentBright: '#FBBF24',
    accentSoftBg: 'rgba(226, 168, 86, 0.14)',
    accentSoftText: '#FDE68A',
    accentBorder: 'rgba(226, 168, 86, 0.4)',
    pillBg: '#E2A856',
    pillText: '#09090B',
    shadowStage: '0 45px 110px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.08)',
    shadowSoft: '0 18px 44px rgba(0, 0, 0, 0.48)',
    wipeGlow: 'rgba(226, 168, 86, 0.85)',
    mood: 'keynote',
  },
  'swiss-bento': {
    id: 'swiss-bento',
    name: '瑞士网格 · 高对比海报风',
    shortName: 'swiss-bento',
    tagline: '高纯度白纸网格 + 硬朗黑框 + 朱砂橙与钴蓝撞色，适合开源项目首发与社交传播冲击。',
    isDark: false,
    pageBg: '#F4F3EE',
    stageCssBg:
      'radial-gradient(circle at 86% 14%, rgba(234, 88, 12, 0.11), transparent 44%), radial-gradient(circle at 12% 86%, rgba(37, 99, 235, 0.09), transparent 45%), linear-gradient(to right, rgba(24, 24, 27, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(24, 24, 27, 0.06) 1px, transparent 1px), #F4F3EE',
    bgSize: '100% 100%, 100% 100%, 48px 48px, 48px 48px, 100% 100%',
    cardBg: '#FFFFFF',
    cardAltBg: '#ECEAE2',
    chromeBg: '#18181B',
    chromeBorder: '#18181B',
    chromeTitleColor: '#E4E4E7',
    borderColor: '#18181B',
    textPrimary: '#111111',
    textMuted: '#3F3F46',
    textSoft: '#71717A',
    accent: '#EA580C',
    accentBright: '#F97316',
    accentSoftBg: '#FFEDD5',
    accentSoftText: '#9A3412',
    accentBorder: '#FB923C',
    pillBg: '#2563EB',
    pillText: '#FFFFFF',
    shadowStage: '14px 14px 0px rgba(17, 17, 17, 0.92)',
    shadowSoft: '6px 6px 0px rgba(17, 17, 17, 0.92)',
    wipeGlow: 'rgba(234, 88, 12, 0.88)',
    mood: 'upbeat',
  },
};

export function getCraftStyle(id) {
  return CRAFT_STYLES[id] || CRAFT_STYLES['editorial-paper'];
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function fileToDataUri(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return '';
  const ext = path.extname(filePath).toLowerCase();
  const mime =
    ext === '.jpg' || ext === '.jpeg'
      ? 'image/jpeg'
      : ext === '.svg'
        ? 'image/svg+xml'
        : 'image/png';
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

export const CJK_FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Inter", sans-serif';

export const MONO_FONT_STACK =
  'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';
