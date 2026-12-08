# 审美复刻仓库（replicas）

把「用户已认可」的审美风格卡，各做成一个**能在浏览器里直接打开的复刻 demo**，再配一份 skill 式的要点说明（SKILL.md），存成一个大的审美仓库。以后做视频要借某个风格时，先看这里的 SKILL.md，再把里面的最短提示词模板交给 Gemini 或 Codex。

## 怎么用

1. 看 `INDEX.md`：每个风格一行（编号、名字、复刻状态、入口文件、Codex 耗时、静态检查）。
2. 打开某风格的 `demo/index.html`（双击即可，不联网，9:16 竖屏舞台，自动循环）。注意：demo 生成时**没有做渲染或录屏**，视觉效果要在本机浏览器打开确认后才算过眼。
3. 读该风格的 `SKILL.md`：核心规律（构图、节奏、配色、运动、质感）、关键参数、最短提示词模板（占位符 `{{主题}}` 等）、常见翻车点、适合讲的 AI 题材、来源链接。每条标【原文】（来自风格卡对原作的描述）或【推断】（复刻时为补足信息做的取舍）。
4. 要把某风格交给 Gemini / Codex：只复制 SKILL.md 里的「最短提示词模板」，再填占位符；别带身份信息或内部路径。

## 目录

```
README.md        本文件
INDEX.md         总索引（由 tools/build.py 生成，别手改）
LICENSES.md      素材与许可登记（目前无外部素材）
styles/          每个风格一个子目录：STY-xxx_短名/
  demo/          自包含 HTML（index.html，可带 app.js / style.css）
  SKILL.md       该风格的要点说明
tools/           本机用的生成与检查脚本（build.py 收产物建索引；mkprompt.py 由风格卡生成给 Codex 的提示；run_card.sh 单张复刻；check.py 静态检查）
```

## 生成方式（可接着做）

- 每张卡在专用的 Codex 隔离工作目录里跑一次 `codex exec -m gpt-6.2-astra -s workspace-write`（允许写工作目录），提示只含卡上的风格描述、约束和验收条件（见 tools/mkprompt.py），产物再拷进本仓库。
- 静态检查只有：HTML 能被 `html.parser` 解析、JS 过 `node --check`、demo 里没有 http(s) 引用、SKILL.md 小节齐全。
- 做完一批后运行 `python3 tools/build.py` 重建 INDEX.md，再 `git add -A && git commit`。
- 暂不推送到 GitHub；要推须先经用户同意。

## 目录约定（FallArt，2026-12-08 起）

- 每个风格的目录名用 ASCII slug：`styles/sty-043-sound-sand-particles/`。slug 在 `tools/meta.py` 的 `SLUGS` 里登记。
- 每个风格目录放：
  - `meta.json`：字段为 id, slug, title_zh, title_en, tags[], tech[], source{label,url,note}, preview, thumb, entry, interactive, needs_mic, license, license_note（可选，说明 MIT 仅指本仓库复刻代码）, date, published。`published` 默认 false，上线前要经审和用户确认。
  - `demo/index.html`：入口固定，只用相对路径，不发任何外网请求。
  - `SKILL.md`：该风格的要点说明。
  - `example.png`：画廊预览图，1600×1000。
  - `thumb.webp`：800×500（可选）。
  - `shot_vertical.png`：竖屏 1080×1920，给用户看。
- 所有画面都用代码做，严禁使用任何生图或生视频模型；截图只能是 demo 的真实截图（无头浏览器静态截图）。画廊图是把竖屏真实截图居中放到 1600×1000 画布上，两侧用同色底补齐，不改画面内容。
- 校验：`python3 tools/meta.py [编号...]` 重新截图并生成画廊图，同时检查 meta.json 必填字段（id、slug、title_zh、source.url、preview、entry、published）。

## 时间定位与联系图（2026-12-08 起）

- 每个 demo 都带 `demo/seek.js`，支持 URL 参数 `?t=<秒>`：打开 `demo/index.html?t=6` 跳到第 6 秒并暂停；`?t=` 不带值或没有该参数时正常播放。seek.js 用虚拟时钟从 0 快进到 t，不改 demo 自身逻辑，所以主要画面要用 requestAnimationFrame 时间戳或 performance.now() 推进，不要用 CSS 动画驱动。
- `shot_vertical.png` 是横排 3 联竖屏联系图（每格 1080×1920，格下标时间点），默认取 5%、50%、90% 时长处。
- meta.json 可选字段：`duration_sec`（demo 一轮时长，秒）、`shot_times`（3 个截图时间点）、`representative_time`（example.png / thumb.webp 用哪一帧；须是 shot_times 之一，默认取中间那格）。
- 生成：`python3 tools/meta.py [编号...]`。

## 减弱动效、画廊图与标签（2026-12-08 起）

- **减弱动效**：每个 demo 带 `demo/motion.js`，响应系统的 `prefers-reduced-motion: reduce`：开启时 demo 停在代表帧（默认 6 秒，可在 `<html data-reduced-motion-t="秒">` 改）并暂停；未开启时不改变行为。URL 带 `?t=<秒>` 时由 seek.js 接管。
- **画廊图**：`example.png` 固定 1600×1000，只由 `tools/meta.py` 生成；`tools/build.py` 不再拷贝它。竖屏内容看 `shot_vertical.png`。
- **只校验**：`python3 tools/meta.py --check [编号...]` 只检查 meta.json 必填字段、图片尺寸、标签，不截图、不写文件。
- **受控标签**：`meta.json` 的 `tags` 是对象 `{technique, use, tech}`，词表在 `tools/tags.json`，每组最多 8 个词，每张卡每组选 1–2 个：
  - 技法 technique：粒子与颗粒、程序化纹理、等高线与地形、拼贴与手绘、轴测与几何体、抽象几何与形状隐喻、点阵与节点网络、声音可视化
  - 用途 use：讲数据、讲 AI 原理、讲 AI 风险、讲系统与平台、讲科研与研究生日常、背景与转场、开场与片头
  - 技术 tech：canvas2d、svg、webgl、css、html

## 看图复刻（2026-12-09 起）

- 从 STY-041 起改用「看图复刻」：先从风格卡 `source.url` 页面取 3–6 张参考图放进 `../refs/<编号>/`（不进本仓库），再把参考图用 `-i` 附给 `codex exec -m gpt-6.2-astra -c model_reasoning_effort="xhigh"`，让它照参考图复刻。完整步骤见上一级目录的 `HANDOFF.md`。
- 相关工具：`tools/mkprompt_ref.py`（生成看图提示词）、`tools/run_ref.sh`（附参考图运行 Codex）、`tools/compare.py`（参考图与复刻帧的对照图，存 `../refs/<编号>/compare.png`）、`tools/sanitize_check.py`（提示词脱敏检查）。
- 路径都用相对路径：风格卡默认 `../cards`，Codex 工作目录默认 `../codex_work`，参考图默认 `../refs`，可用环境变量 `AESTHETIC_CARDS`、`AESTHETIC_WORK`、`AESTHETIC_REFS` 覆盖。
- meta.json 的 `review`：`v1` ＝ 文字描述复刻（STY-034..040、STY-043，保留，待出看图更新版）。
