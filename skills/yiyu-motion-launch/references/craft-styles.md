# Studio Craft Styles · 三套电影级视觉工艺预设

`yiyu-motion-launch` v3 默认提供 3 套视觉与声学配套工艺主题，可在 `launch.json` 的 `"style"` 字段或命令行 `--style` 中切换。**开工前务必先给用户确认要哪一套风格。**

| 工艺 ID (`style`) | 风格名称 | 适用产品类型 | 配套立体声情绪 | 标杆样图 |
| :--- | :--- | :--- | :--- | :--- |
| **`editorial-paper`**（默认） | 暖白方格纸 · 编辑部质感 | 独立工具、知识产品、AI 写作/效率产品 | 温暖电钢琴与柔脉冲 (`editorial`) | ![editorial-paper](samples/style-0-editorial-paper.jpg) |
| **`obsidian-keynote`** | 黑曜石舞台 · Keynote 电影感 | 开发者工具、CLI/SDK、AI SaaS 高客单产品 | 深沉影院和弦与清脆动效 (`keynote`) | ![obsidian-keynote](samples/style-1-obsidian-keynote.jpg) |
| **`swiss-bento`** | 瑞士网格 · 高对比海报风 | 开源首发、黑客松作品、强视觉冲击卡片 | 明快律动与弹性点音 (`upbeat`) | ![swiss-bento](samples/style-2-swiss-bento.jpg) |

---

## 参数速查

- **`editorial-paper`**：底色 `#FCFBF7` 建筑方格纸 + 顶部暖琥珀光晕，边框 `1px solid #E4E4E7`，主墨色 `#18181B`，点缀 `#D97706`。
- **`obsidian-keynote`**：底色 `#09090B` 深炭影棚 + 琥珀/靛蓝双边缘光，暗玻璃 macOS 窗口框 `#1B1B20`，拉丝金 `#E2A856`。
- **`swiss-bento`**：底色 `#F4F3EE` 瑞士网格纸 + 硬朗 `1.5px solid #18181B` 边框 + 实体位移投影，朱砂橙 `#EA580C` × 钴蓝 `#2563EB`。
