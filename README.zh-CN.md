# Ticktoon Skill 3.0

Ticktoon 3.0 的 Agent 创作入口：默认直接编写标准 TypeScript 影片项目，也提供少量确定性的 params recipe，用于新闻卡、竞速榜和实拍压字等固定版式。

## 与 Ticktoon 引擎的关系

| | 职责 |
|---|---|
| **Ticktoon 引擎** | `tick(frame)`、Canvas / Three.js、资源与音频、工作台、截图和 MP4 导出 |
| **Ticktoon Skill** | 初始化项目、路由创作需求、参数校验、TTS/素材准备，以及把 recipe 生成标准 3.0 项目 |

Skill 不再维护自己的 storyboard 编译器、预览器、QA 或渲染管线。

## 安装

```bash
npx skills add ticktoon/ticktoon-skill
```

要求 Node.js 22+ 和 Chrome。Skill 固定使用 `ticktoon@3.0.1`；生成的项目也锁定该版本。

## 普通影片（默认）

```bash
node "$SKILL_DIR/platform/cli.mjs" new my-film
cd my-film
```

然后让 Agent 阅读项目内的 `AGENTS.md`，直接编辑 `film.ts` 和 `scenes/`：

```bash
npm run check
npx ticktoon reload
npx ticktoon sheet --evenly 5 --columns 3
npx ticktoon workbench
npx ticktoon render --out out/film.mp4   # 仅在明确要求导出时
```

## 固定 params recipe

```bash
node "$SKILL_DIR/platform/cli.mjs" recipe list
node "$SKILL_DIR/platform/cli.mjs" new my-news --recipe news-broadcast
node "$SKILL_DIR/platform/cli.mjs" generate --dir my-news
```

| Recipe | 画幅 | 内容 |
|---|---|---|
| `news-broadcast` | 1080×1920 | 突发新闻标题、正文、来源和键盘声 |
| `bar-race` | 1080×1920 | 2–18 个实体的起点到终点竞速排行 |
| `footage` | 1920×1080 | 本地/Pexels 视频、压屏短句、旁白和逐字字幕 |

需要先准备本地素材时：

```bash
node "$SKILL_DIR/platform/cli.mjs" new my-video --recipe footage --no-generate
node "$SKILL_DIR/platform/cli.mjs" assets fetch --dir my-video  # 仅 Pexels 查询需要
node "$SKILL_DIR/platform/cli.mjs" generate --dir my-video
```

修改项目根目录的 `recipe.json` 后重新运行 `generate`。生成的 `film.ts`、`scenes/`、资源声明和 `timeline.json` 不应手改；需要自由创作时改用普通 Ticktoon 项目。

## 生成后的项目

```text
my-film/
├─ film.ts
├─ scenes/
├─ assets/
├─ ticktoon.json
├─ timeline.json
├─ recipe.json          # 仅 recipe 项目
└─ AGENTS.md
```

## 旧版本

旧 2.x storyboard / scene 工程继续使用 `ticktoon@2.0.0` 和对应旧版 skill。本分支不提供 storyboard、scene/setup 或旧 CLI 的自动迁移兼容。

更多引擎信息见 [Ticktoon 3.0 更新说明](https://github.com/ticktoon/ticktoon/blob/main/docs/release-3.0.zh-CN.md) 和 [引擎使用文档](https://github.com/ticktoon/ticktoon/blob/main/docs/engine.zh-CN.md)。

## 许可证

Apache-2.0，详见 [LICENSE](LICENSE)。
