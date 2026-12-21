# Ticktoon Skill 3.0 架构

> 本文描述当前 `develop` 分支的实际结构。旧 storyboard 编译器和 Preview Studio 设计已移至 [`archive/`](archive/README.md)。

## 定位

Skill 是 Ticktoon 3.0 的 Agent 创作扩展层：

- 普通影片：直接生成标准 Ticktoon TypeScript 项目，由 Agent 编写 `film.ts` / `scenes/`。
- 固定 recipe：Agent 只维护 `recipe.json` 中的参数、旁白和素材，由生成器产出标准 Ticktoon 项目。
- 预览、圈注、截图和导出使用 Ticktoon 自己的工作台与 CLI；Skill 不再维护第二套渲染器。

## 目录

```text
skills/ticktoon/
├─ SKILL.md                     # Agent 入口与路由
├─ platform/
│  ├─ cli.mjs                   # tt new / generate / recipe / assets fetch
│  ├─ project/
│  │  ├─ new.mjs                # 普通项目与 recipe 项目初始化
│  │  ├─ recipe3.mjs            # params → Ticktoon 3.0 项目
│  │  └─ recipe-view.mjs        # recipe list/show 视图
│  ├─ compile/                 # 仅保留参数校验、TTS、时间规划等生成期辅助
│  └─ kit/                      # 生成模板所需的轻量绘制 helper
├─ recipes/<id>/
│  ├─ recipe.json               # 参数、资源、字幕和音频契约
│  ├─ recipe.example.json       # 示例 recipe.json
│  ├─ recipe.md                 # Agent 使用说明
│  └─ template.js               # 固定视觉模板
├─ scripts/providers/           # TTS、Pexels、Web 素材
└─ assets/                      # 字体、地图、BGM、SFX 等共享资源
```

## 普通影片

```text
tt new <dir>
  → Ticktoon initProject
  → film.ts / scenes/ / ticktoon.json / timeline.json / README.md（指向 node_modules/ticktoon/docs/AGENTS.md）
  → Agent 按契约 node_modules/ticktoon/docs/AGENTS.md 修改源码
  → npm run check
  → ticktoon workbench / sheet / render
```

`general` 不再是 recipe，也不出现在 `recipe list` 中。

## Recipe 数据流

```text
recipe.json
  → recipe manifest / params 校验
  → TTS（可选）与场景时长、cues 规划
  → 复制字体、图片、视频、BGM、SFX
  → 生成 film.ts、scenes/recipe.ts、recipe-template.ts、captions.ts
  → 写 ticktoon.json resources 与 timeline.json audio/cues
  → npm run check
```

`recipe.json` 的结构为：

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

生成器仍复用旧 `schema.mjs`、`resolve.mjs`、`plan.mjs` 中的参数规范化、TTS 和 cue 对齐逻辑，但这些只是**生成期辅助函数**；运行时不存在 storyboard、scene/setup 或 composition 协议。

## 时间与音频

- 每个 recipe scene 都有显式全局起点 `start` 和时长 `duration`。
- 模板内使用 `localT = api.t - scene.start`，不能使用独立场景时钟或跨帧可变状态。
- 旁白、BGM、音效写入 `timeline.json` 的 `audio`，使用全局秒数。
- 字幕写入 `cues`，`chars` 时间也是绝对时间。
- 视频通过 `api.video(name, sourceTime)` 读取；GLB 通过 `api.model()` 使用。

## 工作台与临时会话

- `workbench` / `studio`：由用户或 Agent 显式启动，用于播放、预览和圈注。
- `shot` / `sheet` / `render`：使用独立 receiver 和临时标签页，不依赖、不关闭 Studio。
- 临时会话结束后关闭自己的 receiver/target；共享 Chrome/GPU 可继续复用。
- `feedback` 直接读写 `.ticktoon/annotations.json`，不要求 Studio 存活。

## 素材与凭证

- Pexels 查询由 `scripts/providers/assets.mjs` 和 `asset-fetch.mjs` 处理，下载缓存与授权清单保留在项目中。
- `params.src` 回写为项目相对路径，生成时复制到 `assets/video/`。
- 凭证通过环境变量或 `scripts/auth.mjs` 配置，禁止写入 recipe、项目源码或日志。

## 测试

```bash
cd skills/ticktoon
npm test
node scripts/doctor.mjs --json
node platform/cli.mjs recipe list
```

新增生成器逻辑应覆盖参数校验、资源路径、全局时间、timeline/cues 和重复生成的一致性。三个 recipe 的端到端验收还应包含 `npm run check`、关键帧截图，以及至少一个含音频的 MP4 导出。
