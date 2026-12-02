<p align="center">
  <a href="https://ui.yiyuworks.com">
    <img src="https://raw.githubusercontent.com/yiyu-works/yiyu-works/main/assets/header.svg" alt="一鱼 · YIYU® Agent Skills" width="100%" />
  </a>
</p>

<h1 align="center">YIYU Agent Skills · 一鱼实战技能集</h1>

<p align="center">
  <strong>专治 AI 写网页「丑、卡、难上线」的 6 个硬核实战 Agent Skills。</strong><br />
  兼容 Claude Code · Cursor · Codex · MIT 开源
</p>

<p align="center">
  <a href="https://ui.yiyuworks.com"><strong>🧪 在线试玩交互工作台 (ui.yiyuworks.com)</strong></a> &nbsp;·&nbsp;
  <a href="https://book.yiyuworks.com"><strong>📖 一鱼实战手册 (book.yiyuworks.com)</strong></a> &nbsp;·&nbsp;
  <a href="https://yiyuworks.com"><strong>🌐 工作室主页</strong></a>
</p>

---

## 快速安装 · Quick Start

一键安装全部一鱼实战 Skills，或按需指定单个技能：

```bash
# 安装全部技能
npx skills add yiyu-works/skills

# 或按需安装单个技能
npx skills add yiyu-works/skills --skill yiyu-anti-slop
```

安装完成后，在 Claude Code / Cursor 中直接用自然语言调用，例如：

```text
使用 yiyu-anti-slop 重构当前落地页，洗掉紫蓝渐变与廉价阴影，改用暖白方格纸编辑部风格。
```

---

## 核心技能矩阵 · 6 Flagship Skills

每个技能都针对独立开发者做 AI 产品时的真实卡点，并在 [ui.yiyuworks.com](https://ui.yiyuworks.com) 配有**在线可交互工作台**：

| 编号 | Skill | 分类 | 解决什么真实问题？ | 源码 |
| :---: | :--- | :---: | :--- | :---: |
| `01` | **`yiyu-anti-slop`** | 视觉重构 | 洗掉 AI 默认紫蓝渐变、过重发光阴影与拥挤排版，内置 4 套编辑部色板与视觉减法清单。 | [`SKILL.md`](skills/yiyu-anti-slop/SKILL.md) |
| `02` | **`yiyu-saas-landing`** | 商业转化 | 首屏互动体验、买断锚点定价、软付费墙截断，以及 Creem / Stripe 收款过审条款自查。 | [`SKILL.md`](skills/yiyu-saas-landing/SKILL.md) |
| `03` | **`yiyu-ai-ux`** | 交互工程 | 解决 AI 对话流式闪烁、抢用户滚动条、15 秒干转圈和断网丢字 4 大高频卡点。 | [`SKILL.md`](skills/yiyu-ai-ux/SKILL.md) |
| `04` | **[`yiyu-motion-launch`](skills/yiyu-motion-launch/SKILL.md)** | 推广动效 | 内置 Playwright + FFmpeg 本地导演引擎：代码驱动网页对比录屏，导出 `16:9`、`9:16`（含 18% 安全区）与 `GIF` + 四格质检接触表。 | [`SKILL.md`](skills/yiyu-motion-launch/SKILL.md) |
| `05` | **`yiyu-cover-craft`** | 视觉资产 | 纯画面无字生图规范 + 左侧暗角安全区前端叠字 + 批量压至 100KB 内。 | [`SKILL.md`](skills/yiyu-cover-craft/SKILL.md) |
| `06` | **`yiyu-browser-qa`** | 质量验收 | 拒绝“编译通过就上线”：桌面（1280px）+ 手机（390px）双视口零报错、零坏图验收清单。 | [`SKILL.md`](skills/yiyu-browser-qa/SKILL.md) |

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
