---
name: ticktoon
description: 用 Ticktoon 3.0 创建、修改、预览和导出代码视频。默认在标准 TypeScript 项目中编写 film.ts / scenes，也可使用新闻卡、竞速榜、实拍压字等确定性 params recipe。用户提出视频创作、画面修改、审片或 MP4 导出需求时使用。
---

# Ticktoon 3.0

Ticktoon 项目只有一个 `tick(frame)` 入口和一条绝对时间线。预览、截帧、圈注和导出都由 Ticktoon 工作台与 CLI 完成，不再使用 storyboard、scene/setup、Preview Studio 或旧编译链。

`SKILL_DIR` 指本文件所在目录。`tt` 命令统一写成：

```bash
node "$SKILL_DIR/platform/cli.mjs" <command>
```

## 路由：普通影片还是 recipe？

- 用户要自由创作、图解、MG、数据可视化、代码、粒子、Three.js、3D 或自定义风格：走**普通影片**。
- 用户明确选择某个固定模板，或需求精确匹配 `news-broadcast`、`bar-race`、`footage` 的固定版式：走 **recipe**。
- 不确定时默认普通影片；不要为了套模板而改变用户的内容和视觉目标。

## 1. 普通影片

新建项目：

```bash
node "$SKILL_DIR/platform/cli.mjs" new <dir>
cd <dir>
```

已有 Ticktoon 3.0 项目时直接进入项目目录，不要重新初始化。

然后：

1. 阅读项目内的 `AGENTS.md`，它是画面规则、资源声明、诊断修复和时间模型的权威契约。
2. 编辑 `film.ts` 和 `scenes/`。不要恢复 scene/setup、局部时钟或跨帧可变状态。
3. 修改后运行：

```bash
npm run check
npx ticktoon reload
```

4. 需要检查构图时，用少量指定时间点的截图或联系表：

```bash
npx ticktoon shot 2 6 10
npx ticktoon sheet --evenly 5 --columns 3
```

5. 打开或复用工作台，由人播放、seek 和圈注：

```bash
npx ticktoon workbench --detach
```

收到圈注后用 `npx ticktoon feedback --json` 读取，修改普通影片源码，再用 `npx ticktoon feedback resolve <id>` 处理。

只有用户明确要求导出 MP4 时才运行：

```bash
npx ticktoon render --out out/film.mp4
```

**导出后不要关闭工作台或浏览器，也不要执行 `npx ticktoon close`。** 工作台需要保留给用户播放、seek 和圈注；只有用户明确要求关闭或排查浏览器故障时才关闭。若工作台已经退出，再用 `npx ticktoon workbench` 恢复。

## 2. Params recipe

查看当前货架：

```bash
node "$SKILL_DIR/platform/cli.mjs" recipe list
node "$SKILL_DIR/platform/cli.mjs" recipe show <id>
```

当前只有：

- `news-broadcast`：竖版突发新闻卡，无旁白。
- `bar-race`：竖版起点到终点的竞速排行榜，无旁白。
- `footage`：横版本地/Pexels 实拍、压屏短句、旁白和逐字字幕。

### 创建与生成

```bash
# 使用示例参数创建并立即生成
node "$SKILL_DIR/platform/cli.mjs" new <dir> --recipe <id>

# 需要先替换本地视频、素材或参数时，先只创建 recipe.json
node "$SKILL_DIR/platform/cli.mjs" new <dir> --recipe footage --no-generate
```

项目根目录的 `recipe.json` 是唯一参数源：

```json
{
  "id": "footage",
  "schemaVersion": 1,
  "meta": { "title": "项目标题" },
  "scenes": [
    {
      "id": "s01",
      "narration": "可选旁白",
      "duration": 6,
      "params": {}
    }
  ]
}
```

修改 `scenes[].params`、`narration`、`duration` 后重新生成：

```bash
node "$SKILL_DIR/platform/cli.mjs" generate --dir <dir>
cd <dir> && npm run check
```

生成器会重建 `film.ts`、`scenes/`、资源声明和 `timeline.json`。不要手改这些生成物；需要自由改画面时，改用普通 Ticktoon 项目，不再受 recipe 参数契约约束。

### Pexels key 检查与配置

使用 `pexels:` 查询前，先检查凭证状态：

```bash
node "$SKILL_DIR/scripts/auth.mjs"
node "$SKILL_DIR/scripts/doctor.mjs" --json
```

如果缺少 `PEXELS_API_KEY`，让用户自行在终端配置，不要要求用户把密钥粘贴到对话中：

```bash
node "$SKILL_DIR/scripts/auth.mjs" set PEXELS_API_KEY <key>
```

也可以设置 `PEXELS_API_KEY` 环境变量。凭证只从环境变量或 `~/.dh-video/credentials.json` 读取，不写入 `recipe.json`、项目源码、日志或素材清单。Volc TTS 的 `VOLC_TTS_APP_ID` / `VOLC_TTS_ACCESS_TOKEN` 使用同一套检查与配置方式。

### 素材与声音

- 图片、字体和视频由生成器复制进项目并写入 `ticktoon.json`。
- `footage` 的 `params.src` 可以是本地视频路径；使用 `pexels:` 查询前先运行：

```bash
node "$SKILL_DIR/platform/cli.mjs" assets fetch --dir <dir>
node "$SKILL_DIR/platform/cli.mjs" generate --dir <dir>
```

- 旁白、BGM、键盘音效和逐字时间写入 `timeline.json`。Recipe 生成使用 skill 自己的 TTS provider（Edge 或 Volc），缓存位于 `.ticktoon/recipe/tts/`；普通影片仍可使用引擎脚手架自带的 `npm run voice -- --write`。两者都输出 3.0 `timeline.json` 和 cues，但不是同一个 TTS 客户端实现。
- 需要严格复现时保留 TTS 缓存，并记录视频来源与授权。

## 3. 红线

- 不引入 storyboard、scene/setup、`scene.code`、`scene.params` 旧运行时或旧 `tt build/preview/qa/det` 流程。
- 不维护第二套预览、截图、圈注或 MP4 导出链路；统一使用 `ticktoon` CLI 与工作台。
- 不使用墙钟、未播种随机数、网络请求驱动画面或依赖上一帧状态。
- 内容任务不修改 recipe 模板、公共 kit、编译器或 Ticktoon 引擎；配方扩展属于开发任务。
- 下载素材必须记录来源与授权；示例数据必须明确标注“示例”或“虚构”。
