---
name: yiyu-motion-launch
description: Product Launch Studio powered by Playwright + FFmpeg. Give AI one live URL or local web app and export 4 synchronized launch deliverables in one pipeline: (Mode A) 16:9 cinema launch film with 3D perspective wipe & multi-device showcase, (Mode B) 9:16 vertical short with enforced 18% platform safe zone, (Mode C) 4-card 1242x1656 Xiaohongshu 3:4 carousel + 1200x630 OpenGraph card, and (Mode D) GitHub README GIF preview—complete with synthesized 48kHz stereo music bed, foley SFX, and optional zero-key edge-tts voiceover.
---

# Yiyu Motion Launch v3 · 产品上线全套宣发工坊

丢给 Agent **一个网址或本地前端项目**，一次抓取桌面端、手机端与前后对比实机素材，即可同步派生 **4 种上线宣发成品**：

| 交付形态 | 适用平台与场景 | 产物与渲染脚本 |
| :--- | :--- | :--- |
| **Mode A · 16:9 电影发布片** | X (Twitter) · Product Hunt · B站横屏 · 官网首屏 | `1920×1080` 60/30fps H.264 MP4 + 立体声配乐与音效（`render-cinema.mjs`） |
| **Mode B · 9:16 竖屏短片** | 小红书 · 抖音 · 视频号（严格预留底部 18% 安全区） | `1080×1920` 竖屏 MP4 + 同步字幕胶囊（`render-cinema.mjs`） |
| **Mode C · 小红书 3:4 套图 & OG 卡** | 小红书图文（4 张 `1242×1656`）· GitHub / X 分享封面（`1200×630`） | `01-cover` ~ `04-cta.png` + `og-card-1200x630.png` + `_qa_grid.jpg`（`render-posters.mjs`） |
| **Mode D · README 高清 GIF & 实时 DOM 录屏** | GitHub README 动态演示 · 纯实时页面交互操作录制 | 800px 调色板优化 GIF + 保留兼容实时 DOM 导演 `render-video.mjs` |

---

## 三大内置电影级工艺预设（`style`）

开工前向用户确认要使用哪一套风格（详见 [`references/craft-styles.md`](references/craft-styles.md)）：

| 工艺 ID | 风格名称 | 视觉与声学特征 | 标杆样图 |
| :--- | :--- | :--- | :--- |
| **`editorial-paper`**（默认） | 暖白方格纸 · 编辑部质感 | `#FCFBF7` 建筑方格纸 + 1px 细边框 + 琥珀点缀 + 温暖电钢琴配乐 | ![editorial-paper](references/samples/style-0-editorial-paper.jpg) |
| **`obsidian-keynote`** | 黑曜石舞台 · Keynote 电影感 | `#09090B` 深炭影棚 + 琥珀/靛蓝双边缘光 + 暗色玻璃浏览器框 | ![obsidian-keynote](references/samples/style-1-obsidian-keynote.jpg) |
| **`swiss-bento`** | 瑞士网格 · 高对比海报风 | `#F4F3EE` 硬朗网格 + `1.5px` 实黑位移阴影 + 朱砂橙与钴蓝撞色 | ![swiss-bento](references/samples/style-2-swiss-bento.jpg) |

---

## 核心铁律（Hard Rules）

1. **先定风格与交付形态，再出图写片**：先向用户确认目标 URL、期望交付形态（默认 Mode A+B+C+D 全套）与视觉风格（`editorial-paper` / `obsidian-keynote` / `swiss-bento`）。
2. **禁止脑补选择器与虚假数字**：所有页面截图均通过 `capture-assets.mjs` 真实无头浏览器抓取；任何 Before/After 说明文案必须有据可查，严禁编写未经实测的转化率或收入保证。
3. **9:16 竖屏严守底部 18% 安全区铁律**：`1080×1920` 画面底部 `346px` 内禁止放置主标题、按钮或核心字幕，防止被小红书/抖音底栏遮挡（参考 `references/platform-safe-zones.md`）。
4. **交付前必须双目检接触表**：
   - 视频导出后必须运行 `check-frames.mjs` 生成 `contact-16x9.png` 与 `contact-9x16.png`；
   - 套图导出后生成 `posters/_qa_grid.jpg`；
   - 必须用图片查看工具逐张检查中英文清晰度、3D 视窗无裁切、手机框不遮挡主标题，以及 `9:16` 底部 18% 无遮挡。

---

## 环境依赖

- **Node.js `18+`** + **`playwright`**（已安装 Chromium）
- **`ffmpeg`**（用于 H.264 视频编码与 GIF 调色板生成）
- *可选配音*：`uv`（零 Key 免费运行 `edge-tts` 中文/英文语音旁白）

---

## v3 全套一键导演工作流（推荐）

### Step 1：编写 `launch.json`
从 [`templates/launch-studio.json`](templates/launch-studio.json) 复制模板，填入你的产品网址、Before/After 对比点击触发器、核心卖点与安装命令。

### Step 2：一条命令渲染全套资产（抓图 → 立体声配乐 → 3D 发布片 → 3:4 套图 → 质检表）

```bash
node skills/yiyu-motion-launch/scripts/render-all.mjs \
  ./launch.json \
  --out-dir ./output/my-launch \
  --style editorial-paper \
  --formats 16:9,9:16,gif
```

#### 分步调用与进阶选项（可选配音 / 自带 BGM）

```bash
# 1. 单独抓取桌面(1440x900) / 手机(390x844) / Before-After 实机图
node skills/yiyu-motion-launch/scripts/capture-assets.mjs ./launch.json --out-dir ./output/my-launch

# 2. (可选) 使用免费免 Key 的 edge-tts 生成五幕卡点同步旁白（自动裁静音 + 时长对齐不跨幕）
uv run --with edge-tts python3 skills/yiyu-motion-launch/scripts/generate-voiceover.py \
  --segments ./voice-segments.json \
  --duration 17.6 \
  --voice zh-CN-YunxiNeural \
  --rate +8% \
  --out ./output/my-launch/voiceover-synced.wav

# 3. 渲染 3D 电影短片（支持 --bgm 与 --voiceover 自动混音降噪鸭嘴避让）
node skills/yiyu-motion-launch/scripts/render-cinema.mjs ./launch.json \
  --out-dir ./output/my-launch \
  --style obsidian-keynote \
  --voiceover ./output/my-launch/voiceover-synced.wav \
  --formats 16:9,9:16,gif

# 4. 导出小红书 3:4 四联套图 + 1200x630 OG 卡 + _qa_grid.jpg
node skills/yiyu-motion-launch/scripts/render-posters.mjs ./launch.json \
  --out-dir ./output/my-launch \
  --style editorial-paper
```

### Step 3：强制视觉质检
打开并目检以下产物后，再交给用户或发布上线：
- `./output/my-launch/contact-16x9.png`（16:9 四格抽帧质检）
- `./output/my-launch/contact-9x16.png`（9:16 四格抽帧质检 + 底部 18% 安全区核验）
- `./output/my-launch/posters/_qa_grid.jpg`（小红书 3:4 四联套图 2×2 总览）
- `./output/my-launch/posters/og-card-1200x630.png`（分享卡片）

---

## 兼容模式：纯实时 DOM 交互点击录屏

若只需要对单个实时页面做连续滚动、实时点击和放大镜录屏（不需 3D 多设备舞台与小红书套图），仍可继续使用 v2 实时导演流：

```bash
node skills/yiyu-motion-launch/scripts/inspect-page.mjs <url> --viewport 1280x800 --out inspect.json
node skills/yiyu-motion-launch/scripts/render-video.mjs storyboard.json --out-dir ./output --formats 16:9,9:16,gif --sfx
node skills/yiyu-motion-launch/scripts/check-frames.mjs ./output/my-launch-16x9.mp4 --out ./output/contact-16x9.png
```

---

## 模板与参考文档
- [`templates/launch-studio.json`](templates/launch-studio.json) — v3 全套产品发布配置文件模板
- [`references/craft-styles.md`](references/craft-styles.md) — 三套视觉工艺配色与声学参数规范（含对比样图）
- [`references/hooks-and-pacing.md`](references/hooks-and-pacing.md) — 15 秒无声/有声钩子文案与节奏公式
- [`references/platform-safe-zones.md`](references/platform-safe-zones.md) — 9:16 竖屏底部 18% 安全区精确尺寸
