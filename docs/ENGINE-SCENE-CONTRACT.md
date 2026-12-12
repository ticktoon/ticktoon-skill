# 引擎 scene 与 composition 契约（开发）

本文面向平台、recipe 模板和引擎维护者。Agent 创作入口是 `skills/ticktoon/references/storyboard.md` 与 `authoring-code.md`；这里的注入、协议和 params 模板字段不是 storyboard 创作接口。

## Canvas scene

`code` 是同步函数体，每帧接收 `ctx` 与冻结的 `api`：

- `api.t` / `api.d`：场景内相对秒数与场景时长。
- `api.W` / `api.H`：逻辑画幅。
- `api.cues`：场景相对时间的只读 cues，每项含 `chars: [{ text, start, end }]`。
- `api.seed` / `api.rng()`：确定性种子与 RNG 函数；`const rand = api.rng()` 后用 `rand()`。
- `api.img(name)` / `api.data(name)`：读取本场已预载图片或 data 原始字节（`Uint8Array`）。
- `api.video(name)`：只能在逐帧 draw 中读取；宿主尚未发布当前帧时返回 `null`。

禁止墙钟、`Math.random()`、异步绘制、帧间可变历史和 Canvas 像素回读。

## 代码注入与 Three 推断

`platform/compile/emit.mjs` 在 scene 前拼接 `TT`、`CAPTIONS`、`FONTS`、`RULES` 与 `FILM`，引擎通过 `new Function('ctx', 'api', code)` 执行。只注入本场使用的 kit；成员以 `platform/kit/index.json` 为准。

code 场的 Three 不是 Agent 输入能力：`usesThree(setup, code)` 根据 `api.three(` / `THREE` 推断，emit 将内部 `needs: ['three']` 写入 composition。`scene.setup` 位于 draw 外层，其变量由 draw 闭包捕获；Agent 不需要、也不能在 storyboard 中声明 `scene.needs`。

params 模板在顶层定义 `function draw(g, p)`，由 emit 传入 `G0` 与 `P0`。模板资源写在 `template.resources`，Three / 图片 / 视频能力由 recipe 维护字段 `template.needs` 声明；params 模板不注入 `RULES`。

## Timeline 与 composition

composition 顶层只有 `scenes[]` 与 `audio[]`：

- 场景有序、连续，每场从 0 开始按场景相对时间画满整帧；时长之和等于 composition 时长。
- 场景起点由编译期按顺序累加，画幅继承 composition。
- 每个场景有唯一 `id`；`background` 默认 `#000000`，`seed` 默认 `0`，`cues` 默认 `[]`。
- 所有 cues 都是场景相对时间；每个 cue 必须带 `chars` 数组。
- 音频是绝对时间线上的扁平事件：`{ src, at, duration, role, volume, sourceStart, fadeIn, fadeOut }`。`role: 'bgm'` 可循环，事件不得越过 composition 时长。

完整编译阶段、转场时间轴和 QA 语义见 [ARCHITECTURE.zh-CN.md](ARCHITECTURE.zh-CN.md)。
