# Recipe 开发与维护

本文面向新增或维护固定 params recipe 的开发者，不进入普通 Agent 创作路径。

## 一个 Recipe 的组成

```text
recipes/<id>/
├─ recipe.json          # id、名称、触发词、params schema、资源、字幕和音频默认值
├─ recipe.example.json  # 可直接生成的示例项目参数
├─ recipe.md            # Agent 使用说明、字段限制、视觉与验收要求
└─ template.js          # 固定画面模板
```

`tt recipe list` 只显示 `listed !== false` 的配方；`tt recipe show <id>` 输出 Agent 所需视图，`--dev` 额外显示 rules 和模板维护字段。

## 参数契约

`recipe.json` 继续使用现有字段：

- `template.params`：字段类型、必填、长度、范围和说明。
- `template.resources`：字体、图片等共享资源。
- `template.needs`：是否需要 image / video / three。
- `captions`：字幕样式和默认排版。
- `audio`：BGM 情绪、音量、淡入淡出等。
- `rules`：版式安全区和内容约束。

`recipe.example.json` 是项目的初始 `recipe.json`，结构为：

```json
{
  "id": "<recipe-id>",
  "schemaVersion": 1,
  "meta": { "title": "示例标题" },
  "scenes": [
    {
      "id": "s01",
      "duration": 10,
      "narration": "可选旁白",
      "params": {}
    }
  ]
}
```

无旁白场景必须提供 `duration`；有旁白时可由 TTS 时长和首尾留白自动决定，也可用 `targetDuration` 约束。

## 模板接口

模板保留 `draw(g, p)` 形式，其中：

- `g.ctx` / `g.W` / `g.H`：Canvas 上下文和逻辑尺寸。
- `g.t` / `g.sceneT`：当前 scene 内的局部时间。
- `g.dur`：当前 scene 时长。
- `g.api.img(name)` / `g.api.video(name)`：3.0 资源读取适配。
- `g.fonts`：已声明字体键。
- `g.film.start` / `g.film.duration` / `g.film.chapters`：全片时间和章节信息。

生成器会把模板复制为 `scenes/recipe-template.ts`，并加入 `// @ts-nocheck`，因此旧 JavaScript 模板不需要一次性补全所有类型。公共绘制 helper 只复制该 recipe 实际需要的轻量 kit 文件。

## 生成器

核心入口：

```text
platform/project/recipe3.mjs
```

负责：

1. 读取并校验 `recipe.json`。
2. 复用 TTS、时长规划和 cue 对齐逻辑。
3. 复制字体、地图、视频、BGM、SFX。
4. 生成 `film.ts`、`scenes/recipe.ts`、`recipe-template.ts` 和可选 `captions.ts`。
5. 写 `ticktoon.json` 的尺寸、时长和 resources。
6. 写 `timeline.json` 的全局 audio 和 cues/chars。
7. 刷新 `ticktoon.resources.d.ts`。

`tt new <dir> --recipe <id>` 会初始化标准项目并立即生成；`--no-generate` 只写示例 `recipe.json`。修改参数后执行：

```bash
tt generate --dir <project>
```

生成文件不应手改；需要自由创作时改用普通 Ticktoon 项目。

## 新增 Recipe 的步骤

1. 新建 `recipe.json`、`recipe.example.json` 和 `recipe.md`。
2. 将固定视觉实现为 `template.js`，只暴露声明过的参数。
3. 在 `FORMATS` 中登记画幅（如与默认值不同）。
4. 确认所需字体、图片、BGM、SFX 均在 `assets/` 或 recipe 自己的资源清单中。
5. 用示例参数运行 `tt new`，执行 `npm run check`。
6. 用 `npx ticktoon sheet` / `shot` 检查首帧、中段和结尾。
7. 有旁白、字幕或视频时，验证 `timeline.json`、资源路径、seek 和 MP4 音频。
8. 连续生成两次，确认源码、资源清单和 timeline 一致。

## 验收

- 参数缺省值、必填项、长度和数量限制有明确错误。
- 不使用 `Date.now()`、未播种随机数或跨帧可变状态。
- 所有场景起点和 cue 时间均为全片绝对时间。
- 视频和音频使用项目相对路径，不写入本机绝对路径。
- 示例项目通过 TypeScript 与 Ticktoon 编译。
- 外部素材记录来源、作者、授权和缓存位置。
