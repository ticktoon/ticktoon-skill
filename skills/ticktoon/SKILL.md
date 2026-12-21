---
name: ticktoon
description: 用 Ticktoon 创建、修改、预览和导出代码视频。默认在标准 TypeScript 项目中编写 film.ts / scenes，也可使用新闻卡、竞速榜、实拍压字等确定性 params recipe。用户提出视频创作、画面修改、审片或 MP4 导出需求时使用。
---

# Ticktoon

Ticktoon 项目只有一个 `tick(frame)` 入口和一条绝对时间线。画面、音频、字幕和资源都由项目文件管理。

`SKILL_DIR` 指本文件所在目录。`tt` 命令统一写成：

```bash
node "$SKILL_DIR/platform/cli.mjs" <command>
```

## 路由

- 自由创作、图解、MG、数据可视化、代码、粒子、Three.js、3D 或自定义风格：走**普通影片**。
- 用户明确选择固定模板，或需求精确匹配 `news-broadcast`、`bar-race`、`footage`：走 **recipe**。
- 不确定时默认普通影片，不要为了套模板改变内容和视觉目标。
- 3D / GLB 影片：先读 `references/3d.md`（素材与授权、模型体检、灯光与相机、合成配乐的经验），API 细节以引擎契约里的「GLB / 3D」「高级 3D」两节为准。

## 普通影片

```bash
node "$SKILL_DIR/platform/cli.mjs" new <dir>
cd <dir>
```

已有 Ticktoon 项目时直接进入项目目录，不要重新初始化。

1. 先读契约 `node_modules/ticktoon/docs/AGENTS.md`（项目 `README.md` 也指向它；没装依赖时先 `npm install`），按其中的时间模型、资源声明和诊断规则修改 `film.ts` / `scenes/`。
2. 修改后运行 `npm run check`；后续 `shot` / `sheet` / `render` 会重新编译。
3. 写完或改完，跑一次 `sheet` 联系表看整张图，然后收尾：

   ```bash
   npx ticktoon sheet --evenly 5 --columns 3
   npx ticktoon sheet 1.5 4.5 7.5 --columns 3
   ```

   要不要修、怎么修由你判断；修完不再出图复核，直接进入预览交付。除这一张 `sheet` 外不要再读图：不要看 `assets/` 里的原图、封面和素材，不要从 `out/*.mp4` 抽帧再看，不要用 `npx ticktoon shot <时间...>` 逐张核对，也不要在脚本里自己拼联系表逐镜检查。用户明确说“不用 sheet / 直接渲染”时，渲染完直接交付，不再抽帧。
4. 把联系表路径和检查结论告诉用户；之后的修改按用户的文字反馈或圈注处理，不要自己再开一轮自检。
5. 默认交付 Studio 预览：按下方工作台规则把当前项目的预览交给用户，由用户在工作台查看、圈注并自行点击导出按钮导出 MP4。**不要主动运行 `render` 产出 MP4。**
6. 只有用户明确要求导出 MP4 时，才运行：

   ```bash
   npx ticktoon render --out out/film.mp4
   ```

   完成后报告 MP4 路径即可。

默认交付 Studio 预览而不是直接导出 MP4：完成后把工作台地址交给用户，由用户在页面查看、圈注并自行点击导出按钮导出 MP4。**不要代开宿主预览面板或侧边栏，也不要替用户新开浏览器窗口**——用户手上可能已经有同地址的标签页，代开就会变成两块视图。只有用户明确说“在面板里打开”时才开。

`shot` / `sheet` / `render` 各自在一次性无头 Chrome 中运行，不弹窗口，也不会关闭正在运行的工作台。Studio 是单个常驻服务、服务所有项目：顶栏下拉框原地切项目，切项目不关闭 Studio。交付前先探测：

```bash
npx ticktoon workbench --status
```

输出 JSON：`active`、`url`、`dir`、`headless`。`dir` 是当前显示的项目（空 Studio 未选项目时为空串）；`headless=false` 是用户开的有窗口 Studio，`true` 是 agent 用 `--no-open` 起的无头工作台。按结果处理：

| 状态 | 动作 |
| --- | --- |
| `active=true` | 要换项目就 `npx ticktoon workbench <目录>` 原地切换；然后把 `url` 文本返回用户，不代开面板 |
| `active=false` | 用受管后台任务运行 `npx ticktoon workbench . --no-open`（固定端口 3473、占用顺延），把打印的 URL 文本返回用户；不要把存活寄托在 `--detach` 上，交付后不要主动关闭 |

`workbench` 可不带目录：没有活跃 Studio 时先开空 Studio，由用户在页面下拉框选项目；已有 Studio 只复用、保持当前项目。下拉框扫描 `npx ticktoon config --projects-root <目录>` 配置的父目录（未配置取当前项目父目录，空 Studio 无项目时取当前目录）。

`headless=true` 时页面在私有的一次性无头 Chrome 里，用户手里的旧标签页可能已经失效——交付时提一句“用这个新地址”。

导出时机：默认由用户自己在工作台页面点击导出按钮导出 MP4；只有用户明确要求“导出 MP4 / 渲染成片”时，Agent 才运行 `npx ticktoon render --out out/film.mp4`。不要把 `render` 当作完成创作后的默认步骤。服务停止后页面操作会提示工作台服务已断开，应重启并换用新地址（固定端口通常不变）。如果用户提到已有圈注，按契约 `node_modules/ticktoon/docs/AGENTS.md` 的 feedback 流程读取。

## Params recipe

```bash
node "$SKILL_DIR/platform/cli.mjs" recipe list
node "$SKILL_DIR/platform/cli.mjs" recipe show <id>
```

当前配方：

- `news-broadcast`：竖版突发新闻卡，无旁白；`source` 写整串（含「消息来源：」/`SOURCE: ` 前缀）。
- `bar-race`：竖版竞速排行榜，无旁白。
- `footage`：横版本地/Pexels 实拍、压屏短句、旁白和逐字字幕。

创建和重新生成：

```bash
node "$SKILL_DIR/platform/cli.mjs" new <dir> --recipe <id>
node "$SKILL_DIR/platform/cli.mjs" generate --dir <dir>
```

需要先准备本地视频或素材时，可在 `new` 时加 `--no-generate`。之后只修改 `recipe.json` 的 `scenes[].params`、`narration` 和 `duration`，再重新生成。

生成器会重建 `film.ts`、`scenes/`、资源声明和 `timeline.json`，不要手改这些文件。需要自由调整画面时，改用普通影片项目。

Params recipe 是确定性模板，**不需要常规 `sheet` 或 `shot` 视觉巡检**。生成后只需：

```bash
cd <dir>
npm run check
```

`npm run check` 通过后，按上面的工作台规则把 Studio 预览交给用户，由用户在工作台查看并点击导出按钮导出 MP4；只有用户明确要求导出 MP4 时，才执行 `npx ticktoon render --out out/film.mp4`。只有排查具体模板错误时，才按需定点截图。

### 素材与声音

- 本地图片、字体和视频由生成器复制进项目并写入资源声明。
- `footage` 使用 `pexels:` 查询时，先执行：

  ```bash
  node "$SKILL_DIR/platform/cli.mjs" assets fetch --dir <dir>
  ```

- 缺少 Pexels、Volc 等服务的凭证时，让用户自行配置，不要索要密钥，也不要把密钥写入 `recipe.json`、源码或日志。
- 旁白、BGM、音效和逐字字幕时间写入 `timeline.json`；需要复现时保留 TTS 缓存和素材授权信息。

## 红线

- 不恢复 storyboard、scene/setup 或旧 `tt build/preview/qa/det` 流程。
- 不使用墙钟、未播种随机数、网络请求驱动画面或依赖上一帧状态。
- 内容任务不修改 recipe 模板、公共 kit、编译器或 Ticktoon 引擎；扩展配方属于开发任务。
- 下载素材必须记录来源与授权；示例数据必须明确标注“示例”或“虚构”。
