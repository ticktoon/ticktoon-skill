---
name: ticktoon
description: 用 Ticktoon 创建、修改、预览和导出代码视频。默认在标准 TypeScript 项目中编写 film.ts / scenes，也可使用新闻卡、竞速榜、实拍压字等确定性 params recipe。用户提出视频创作、画面修改、审片或 MP4 导出需求时使用。
---

# Ticktoon

Ticktoon 项目只有一个 `tick(frame)` 入口和一条绝对时间线。画面、音频、字幕和资源都由项目文件管理。

`SKILL_DIR` 指本文件所在目录。下文 `tt` 是下面命令的简写：

```bash
node "$SKILL_DIR/platform/cli.mjs" <command>
```

## 首次使用：先装依赖

首次使用先运行一次（缺依赖会自动安装）：

```bash
node "$SKILL_DIR/scripts/doctor.mjs" --install
```

## 路由

- 自由创作、图解、MG、数据可视化、代码、粒子、Three.js、3D 或自定义风格：走**普通影片**。
- 用户明确选择固定模板，或需求精确匹配 `news-broadcast`、`bar-race`、`footage`：走 **recipe**。
- 不确定时默认普通影片，不要为了套模板改变内容和视觉目标。
- 3D / GLB 影片：先读 `references/3d.md`（素材与授权、模型体检、灯光与相机、合成配乐的经验），API 细节以引擎参考手册的「GLB / 3D」「高级 3D」两节为准。

## 普通影片

```bash
tt new <dir>
cd <dir>
```

已有 Ticktoon 项目时直接进入项目目录，不要重新初始化。

1. 先读引擎参考手册 `node_modules/ticktoon/docs/AGENTS.md`（没装依赖时先 `npm install`），按其中的时间模型、资源声明和诊断规则进行创作；项目的 `README.md` 有最小创作闭环。
2. 代码创作完成后运行 `npm run check`。
3. `npm run check` 通过后，直接交付预览。创作流程里**不读图**：不跑 `sheet`、不跑 `shot`、不看 `assets/` 里的原图和素材、不从 `out/*.mp4` 抽帧，也不在脚本里自己拼联系表。整屏级问题（整片空白、整体发灰、构图全错）由用户在预览里一眼发现，比 agent 读缩略图可靠；逐帧细节更不该由 agent 自己较真。`shot` 只在用户点名某个时间点或明确报错时用于排查，不属于自检。用户明确说「直接渲染」时，渲染完直接交付，不再抽帧。
4. 把检查结论告诉用户；之后的修改按用户的文字反馈或圈注处理，不要自己再开一轮自检。质量靠用户在工作台的反馈循环，不靠 agent 逐帧自我确认。用户提到已有圈注时，按 AGENTS.md 的「圈注反馈」一节处理。
5. 交付按项目 `README.md` 的「交付与工作台」执行：默认交付 Studio 预览，把 URL 文本交给用户，**不要主动运行 `render`**；只有用户明确要求导出 MP4 时，才运行 `npx ticktoon render --out out/film.mp4`，完成后报告 MP4 路径即可。

## Params recipe

```bash
tt recipe list
tt recipe show <id>
```

`tt recipe list` 列出全部配方和各自的适用/不适用场景；`tt recipe show <id>` 看参数、字幕和音频的默认值。

创建和重新生成：

```bash
tt new <dir> --recipe <id>
tt generate --dir <dir>
```

需要先准备本地视频或素材时，可在 `new` 时加 `--no-generate`。之后只修改 `recipe.json` 的 `scenes[].params`、`narration` 和 `duration`，再重新生成。

生成器会重建 `film.ts`、`scenes/`、资源声明和 `timeline.json`，不要手改这些文件。需要自由调整画面时，改用普通影片项目。

Params recipe 是确定性模板，**不需要常规 `sheet` 或 `shot` 视觉巡检**。生成后只需：

```bash
cd <dir>
npm run check
```

`npm run check` 通过后，按项目 `README.md` 的「交付与工作台」交付预览：默认交付 Studio 预览，只有用户明确要求导出 MP4 时，才执行 `npx ticktoon render --out out/film.mp4`。只有排查具体模板错误时，才按需定点截图。

### 素材与声音

- 本地图片、字体和视频由生成器复制进项目并写入资源声明。
- `footage` 使用 `pexels:` 查询时，先执行：

  ```bash
  tt assets fetch --dir <dir>
  ```

- 缺少 Pexels、Volc 等服务的凭证时，让用户自行配置，不要索要密钥，也不要把密钥写入 `recipe.json`、源码或日志。
- 旁白、BGM、音效和逐字字幕时间写入 `timeline.json`；需要复现时保留 TTS 缓存和素材授权信息。

## 红线

- 内容任务不修改 recipe 模板、公共 kit、编译器或 Ticktoon 引擎；扩展配方属于开发任务。
