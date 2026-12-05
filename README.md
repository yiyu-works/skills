<p align="center">
  <a href="https://ui.yiyuworks.com">
    <img src="https://raw.githubusercontent.com/yiyu-works/yiyu-works/main/assets/header.svg" alt="一鱼 · YIYU® Agent Skills" width="100%" />
  </a>
</p>

<h1 align="center">YIYU Agent Skills · 一鱼实战技能集</h1>

<p align="center">
  <strong>给 AI 编程助手一个产品网址，3 分钟导出全套上线宣发物料，并治好 AI 网页「丑、卡、难上线」。</strong><br />
  兼容 Claude Code · Cursor · Codex · Gemini CLI · MIT 开源
</p>

<p align="center">
  <a href="https://ui.yiyuworks.com"><strong>🧪 在线试玩交互工作台 (ui.yiyuworks.com)</strong></a> &nbsp;·&nbsp;
  <a href="https://book.yiyuworks.com"><strong>📖 一鱼实战手册 (book.yiyuworks.com)</strong></a> &nbsp;·&nbsp;
  <a href="https://yiyuworks.com"><strong>🌐 工作室主页</strong></a>
</p>

---

## 王牌技能：`yiyu-motion-launch` v3（产品上线全套宣发工坊）

丢给 Agent **一个线上网址或本地开发地址**，自动调起 Playwright 无头浏览器抓取桌面端（`1440×900`）、手机端（`390×844`）与改造前后对照实机素材，一次同步导出 **4 种上线交付物**：

### 🎬 实拍有声演示视频（17.6s · 含中文旁白 + 48kHz 立体声配乐）

<p align="center">
  <a href="https://ui.yiyuworks.com/examples/yiyu-motion-launch-demo.mp4" title="点击在线播放 1080p 有声高清成片">
    <img src="skills/yiyu-motion-launch/references/samples/demo-preview.gif" alt="Yiyu Motion Launch v3 Demo Preview" width="840" />
  </a><br />
  <sub>👆 点击动图直接浏览器播放 <a href="https://ui.yiyuworks.com/examples/yiyu-motion-launch-demo.mp4"><strong>1080p 有声完整成片 (MP4)</strong></a> &nbsp;·&nbsp; <a href="skills/yiyu-motion-launch/references/samples/demo-16x9.mp4"><strong>仓库内原片</strong></a> &nbsp;·&nbsp; <a href="https://github.com/yiyu-works/skills/releases/tag/v3.0.0"><strong>Release v3.0.0 下载（含 9:16 竖屏版）</strong></a></sub>
</p>

- **Mode A · `16:9` 3D 电影发布片（`1920×1080`）**：3D 透视拉幕 Before/After + 桌面与 iPhone 同屏演示 + 命令行打字 + 48kHz 立体声环境配乐与动作音效。
- **Mode B · `9:16` 竖屏短视频（`1080×1920`）**：适配小红书 / 抖音 / 视频号，强制预留底部 18% 平台安全区，可选免费免 Key 的 `edge-tts` 中文/英文旁白。
- **Mode C · 小红书 `3:4` 四联套图（`1242×1656`）+ OpenGraph 分享卡（`1200×630`）**：封面、对照拆解、双端展示、CTA 行动卡及 `2×2` 质检表一次出齐。
- **Mode D · GitHub README 高清 GIF & 实时 DOM 交互录屏**：调色板优化 `800px` GIF，兼容纯实时点击/滚动/放大镜录屏模式。

### 三套内置电影级视觉工艺（同构图实拍渲染）

| 工艺 ID (`style`) | 风格名称 | 适用场景 | 实拍标杆样图 |
| :---: | :--- | :--- | :---: |
| **`editorial-paper`**（默认） | 暖白方格纸 · 编辑部质感 | 独立工具 · AI 应用 · 知识产品 | ![editorial-paper](skills/yiyu-motion-launch/references/samples/style-0-editorial-paper.jpg) |
| **`obsidian-keynote`** | 黑曜石舞台 · Keynote 电影感 | 开发者工具 · CLI/SDK · AI SaaS | ![obsidian-keynote](skills/yiyu-motion-launch/references/samples/style-1-obsidian-keynote.jpg) |
| **`swiss-bento`** | 瑞士网格 · 高对比海报风 | 开源首发 · 黑客松 · 强冲击海报 | ![swiss-bento](skills/yiyu-motion-launch/references/samples/style-2-swiss-bento.jpg) |

👉 详细文档与 CLI 用法见 [`skills/yiyu-motion-launch/SKILL.md`](skills/yiyu-motion-launch/SKILL.md)

---

## 快速安装 · Quick Start

```bash
# 安装全部 6 个一鱼实战技能
npx skills add yiyu-works/skills

# 或单独安装王牌上线宣发工坊
npx skills add yiyu-works/skills --skill yiyu-motion-launch
```

安装完成后，在 Claude Code / Cursor 中直接用自然语言调用，例如：

```text
用 yiyu-motion-launch 为 https://yiyuworks.com 生成一套 editorial-paper 风格的上线宣传素材（16:9 + 9:16 + 小红书 3:4 套图）。
```

**本地运行要求**：Node.js `18+`、`playwright` + Chromium、`ffmpeg`（可选中文配音需 `uv` 调用 `edge-tts`）。

---

## 全量实战技能矩阵 · 6 Flagship Skills

每个技能都针对独立开发者做 AI 产品时的真实卡点，并在 [ui.yiyuworks.com](https://ui.yiyuworks.com) 配有**在线可交互工作台**：

| 编号 | Skill | 分类 | 解决什么真实问题？ | 源码 |
| :---: | :--- | :---: | :--- | :---: |
| `01` | **[`yiyu-motion-launch`](skills/yiyu-motion-launch/SKILL.md)** | 上线宣发（王牌） | 丢一个网址，一次导出 `16:9` 3D 电影片、`9:16` 竖屏、小红书 `3:4` 四联套图、`1200×630` OG 卡、README GIF 与 48kHz 立体声配乐。 | [`SKILL.md`](skills/yiyu-motion-launch/SKILL.md) |
| `02` | **[`yiyu-anti-slop`](skills/yiyu-anti-slop/SKILL.md)** | 视觉重构 | 洗掉 AI 默认紫蓝渐变、过重发光阴影与拥挤排版，内置 4 套编辑部色板与视觉减法清单。 | [`SKILL.md`](skills/yiyu-anti-slop/SKILL.md) |
| `03` | **[`yiyu-saas-landing`](skills/yiyu-saas-landing/SKILL.md)** | 商业转化 | 首屏互动体验、买断锚点定价、软付费墙截断，以及 Creem / Stripe 收款过审条款自查。 | [`SKILL.md`](skills/yiyu-saas-landing/SKILL.md) |
| `04` | **[`yiyu-ai-ux`](skills/yiyu-ai-ux/SKILL.md)** | 交互工程 | 解决 AI 对话流式闪烁、抢用户滚动条、15 秒干转圈和断网丢字 4 大高频卡点。 | [`SKILL.md`](skills/yiyu-ai-ux/SKILL.md) |
| `05` | **[`yiyu-cover-craft`](skills/yiyu-cover-craft/SKILL.md)** | 视觉资产 | 纯画面无字生图规范 + 左侧暗角安全区前端叠字 + 批量压至 100KB 内。 | [`SKILL.md`](skills/yiyu-cover-craft/SKILL.md) |
| `06` | **[`yiyu-browser-qa`](skills/yiyu-browser-qa/SKILL.md)** | 质量验收 | 拒绝“编译通过就上线”：桌面（1280px）+ 手机（390px）双视口零报错、零坏图验收清单。 | [`SKILL.md`](skills/yiyu-browser-qa/SKILL.md) |
| `07` | **[`yiyu-craft-3d`](https://github.com/yiyu-works/yiyu-craft-3d)** | 3D 微缩工坊 | 独立仓库：4 种手工材质（木艺/卡纸/纸雕/黏土）× 全离线 Three.js，一键出交互 3D 岛、16:9/9:16 有声片与 3:4 套图（`npx skills add yiyu-works/yiyu-craft-3d`）。 | [在线 3D 岛 ↗](https://ui.yiyuworks.com/examples/yiyu-craft-island/) |

---

## 配套生态 · YIYU Ecosystem

- **🧪 [Yiyu UI 2.0 (`ui.yiyuworks.com`)](https://ui.yiyuworks.com)** — 6 个在线交互工作台：现场切换去 AI 味色板、测试流式断网续传、模拟软付费墙、预览 9:16 分镜轴。
- **📖 [一鱼手册 (`book.yiyuworks.com`)](https://book.yiyuworks.com)** — 大白话交互式实战指南，把每个技能背后的踩坑复盘与完整代码讲透。
- **🌐 [一鱼工作室 (`yiyuworks.com`)](https://yiyuworks.com)** — 品牌主页与全线产品入口。

---

<details>
<summary>归档目录：早期 v0.1.0 实验版基础技能（10 个，保留向后兼容）</summary>

- [`readme-polish`](skills/readme-polish) · [`ui-design`](skills/ui-design) · [`frontend-check`](skills/frontend-check) · [`clear-writing`](skills/clear-writing) · [`html-report`](skills/html-report)
- [`web-slides`](skills/web-slides) · [`web-motion`](skills/web-motion) · [`icon-set`](skills/icon-set) · [`cover-maker`](skills/cover-maker) · [`video-to-article`](skills/video-to-article)

</details>

---

MIT License · © 一鱼 · YIYU® · 反馈与交流：[frankrealm@qq.com](mailto:frankrealm@qq.com)
