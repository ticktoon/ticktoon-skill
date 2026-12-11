---
name: ticktoon
description: 用 Ticktoon 制作或修改短视频，包括数据排行、新闻资讯、实拍压字、图解、动画、代码与 3D 视觉，以及自定义混合风格；支持旁白、逐字字幕、配乐、转场、预览和 MP4 导出。用户提出视频创作、故事板编写、画面修改或成片预览需求时使用。
---

# Ticktoon

通过 `tt` CLI 完成建工程、编译、预览和导出。`<工程>/storyboard.json` 是场景、时间轴和资源声明的唯一手写文件；外部 data 与下载素材按 `resources` 引入。不要手改 `out/` 下的 composition、音频、报告或其他生成物。

`SKILL_DIR` 指本文件所在目录，脚本使用绝对路径调用，cwd 保持在用户工程目录。首次使用或环境异常时运行：

```bash
node "$SKILL_DIR/scripts/doctor.mjs" --install
```

doctor 会检查并补齐环境，不要拆成手动安装、重跑 doctor 等多步。

## 1. 选择 recipe

```bash
node "$SKILL_DIR/platform/cli.mjs" recipe list
node "$SKILL_DIR/platform/cli.mjs" recipe show <id>
```

- 明确匹配新闻卡、排行榜、实拍压字等固定版式：选对应的 params recipe。
- 没有明确匹配的固定模板时，默认选 `general`：包括图解、MG 动画、数据可视化、代码 / 粒子 / Three、3D、实拍混合和自定义风格。
- 没带视觉方向时，先给用户 2–3 个适合本题的方向；不要把某一种旧画风当默认答案。

`recipe show` 的创作视图给出模式、参数和创作相关默认值。需要完整 recipe 维护契约时才由维护者使用 `--dev`，普通创作不需要。

## 2. 分镜先定空间与渲染路径

构思镜头时，默认先评估 Three / GPU 能否更好地承载主视觉，不要只把 Three 当成特殊粒子工具。优秀的空间感通常来自纵深、相机运动、光影、材质和元素在三维中的连续变化，而不只是立体模型。

- **Three / GPU**：空间帧墙、粒子云、代码雨 / 星光、三维主体、透视、穿梭和大规模独立运动元素。
- **Canvas 2D**：标题、字幕、图表、少量线条与覆盖层；纯信息图或固定排版可以全部使用 Canvas。
- **混合使用**：Three 负责空间主视觉，Canvas 负责文字和平面信息，二者可以放在同一场景。

这不是要求所有镜头都 3D 化，而是不要因为熟悉 Canvas 就跳过空间方案评估；最终仍由题材和表达目标决定。

## 3. 写 storyboard 前先定场间衔接

先判断每个边界由“镜头导演”承接，还是需要双帧转场：

1. **镜头导演首选**：在分镜和 `scene.code` 中设计 match cut、粒子变形、动作承接、遮挡或整帧淡出，不声明转场。
2. **转场 kit 只补硬切**：章节、主体、时空明确跳变且没有可承接动作时，才在边界前一场写 `transition: "<预设>"`。

判断标准：观众能否说出“上一镜的什么变成了下一镜的什么”。能，就用镜头导演；不能且硬切不带语义，再选预设。

| 预设 | 语义 |
|---|---|
| `dip-fade` | 柔和交叉淡化，连续叙事或章节切换 |
| `wipe-left` / `wipe-up` | 利落擦入，段落切换或层级递进 |
| `push-left` / `push-up` | 同步推移，换地点或上升升级 |
| `zoom-pop` | 前缩后近，强调新结论或节奏转折 |
| `glitch` | 数据故障与强转折，不要连用 |
| `iris` | 圆窗揭示，聚焦或观察对象切换 |
| `squares-wire` | 方格填满，科技、模块化或界面切换 |
| `morph` | 分条错位与淡化，形态或概念转化 |

转场不增加总片长，声音和旁白时间仍按原场景计算。默认硬切；已有 match cut、形态渐变或整帧淡出时不要叠加同类效果。最后一场不能声明，且边界两场都必须是 code 场景。完整时长、约束和技术协议见 [transition.md](references/transition.md)。

## 4. 创作与验证闭环

```bash
# 建工程；id 来自 recipe list
node "$SKILL_DIR/platform/cli.mjs" new <dir> --recipe <id>

# 编辑 <dir>/storyboard.json 后构建
node "$SKILL_DIR/platform/cli.mjs" build --dir <dir>

# 仅 code 配方：轻量渲染检查并生成联系表
node "$SKILL_DIR/platform/cli.mjs" qa --dir <dir>

# 打开或复用 Preview Studio
node "$SKILL_DIR/platform/cli.mjs" preview --dir <dir> --port 5123
```

- code 场写 `scene.code`，可选 `scene.setup`；params 场只写所选模板要求的 `scene.params`。
- 写 storyboard 前读 [storyboard.md](references/storyboard.md)；写 Canvas / Three 时读 [authoring-code.md](references/authoring-code.md)。
- params recipe 的字段和固定视觉约定读它自己的 `recipe.md` 与 skeleton，不要预读其他 recipe。
- 使用字幕、笔迹、标注、图表、素材等能力时，只读 [references/README.md](references/README.md) 中对应的一篇。
- code 配方在 `qa` 的 `must=0` 且联系表无明显问题后直接预览；params 配方使用固定模板，build 后直接预览，不跑 QA。
- 不要为反复确认构图、稳定帧或入场透明度追加 `stills` / `probe`。它们只用于用户指定时刻或已确认缺陷的定点排障。

默认交付终点是 Preview Studio。用户明确要求导出 MP4 时直接导出当前 composition，不要求再次点击预览确认，也不在导出阶段重新 build、TTS 或 det。导出前检查见 [qa.md](references/qa.md)。

## 5. 旁白、字幕与声音

- `narration` 与 `duration` 互斥；有旁白时使用原生 TTS 和 cue。
- 旁白场需要锁定画面节奏时写 `targetDuration`：语音短则尾部留白，长则按 `NARRATION_OVER_TARGET` 的提示删字或调整目标时长。不要补静音、拉伸语音或手工对齐音轨。
- 有 `narration` 时不要在 `scene.code` 里自绘字幕；字幕 kit 负责逐字时间、字体、位置和安全区。
- BGM、SFX、duck 与旁白混音走编译链。不要外挂旁白、手工混音或做响度母带；成片偏轻时更换 TTS 音色 / 供应商。

详见 [storyboard.md](references/storyboard.md)、[captions.md](references/captions.md) 和 [iterate.md](references/iterate.md)。

## 6. 反馈与改稿

用户反馈或圈注到达后，只改 storyboard，再 build → preview。打开预览和等待圈注的命令、图片读取、ack 与 TTS 缓存语义见 [iterate.md](references/iterate.md)。

## 7. 红线

- 不手改 composition 或其他生成物。
- 不使用墙钟、`Math.random()`、异步绘制或依赖上一帧的可变历史；动画由时间、资源和固定 seed 决定。
- 不引入 FFmpeg 抽帧、转码验证或响度后处理，不先导出 MP4 再截图检查。
- 内容创作任务不临场修改 recipe、公共 kit、编译器或运行时；新增 recipe / kit 属于平台扩展，另行按仓库开发流程处理。
- 凭证只走环境变量；下载素材必须记录来源与授权。
