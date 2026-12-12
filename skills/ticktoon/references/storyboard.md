# storyboard 契约

`<工程>/storyboard.json` 是 Agent 唯一手写的文件；`out/` 下的 composition、报告和视频都由编译器生成，不要手改。

```json
{
  "recipe": "general",
  "format": { "w": 1920, "h": 1080, "fps": 30 },
  "scenes": [
    {
      "id": "s01",
      "duration": 5,
      "resources": [{ "type": "font", "name": "sans-400" }],
      "code": [
        "ctx.fillStyle = '#080D14';",
        "ctx.fillRect(0, 0, W, H);",
        "TT.text(ctx, 'Your idea, drawn frame by frame.', W / 2, H / 2, 72, {",
        "  fontKey: 'sans-400', color: '#F4EFE6', align: 'center', baseline: 'middle'",
        "});"
      ]
    }
  ]
}
```

## 场景与时长

- **`narration` 与 `duration` 结构互斥**：有旁白写旁白（时长 = leadIn + 语音 + hold，recipe 可再声明最短旁白场时长），静默场写 `duration`。两个都写直接报错。
- **`targetDuration` 是旁白场锁定时长的唯一方式**：当场景代码按绝对秒设计（如 `const t = 12 + T`、卡点网格、转场对齐），必须写 `targetDuration`，否则语音长短一变，整条时间轴就与画面错位。写了之后时长恒等于该值：语音放得下就尾部自然留白（不补静音、不改音频），放不下直接报 `NARRATION_OVER_TARGET` 并给出"删几字 / 改成多少秒"。**不要为凑时长去补静音或手工改音频**——那是每片都要重做的补丁。
- 场景起点由编译器按数组顺序累加，总时长是各场时长之和。
- **旁白文案只管"画面讲不了的东西"**：信息、因果、反直觉的点。画面已经演出来的（格子、拨时间轴、帧倒放、效果名）不要念。函数名、表达式、括号、运算符一律不进旁白——TTS 把 `tick(t)` 读成 "tick" 接字母 "t"，括号丢失且两词断开，中文里很突兀；这些符号让画面写。
- 场景没有 `bg` 字段：背景由 `scene.code` / params 模板自己铺满整帧。`camera` 包住场景内容、不包字幕。
- 场景只收 `id / narration / duration / targetDuration / camera / setup / code / params / resources / note / transition / sfx`，**未知键直接报错**。`transition` 只写固定预设名，声明在两个 code 场边界的前一场；双帧视觉时间轴见 `references/transition.md`。
- `scene.sfx` 是可选的场内音效事件：每场最多 12 个，只给明确动作配音，`at` 是相对场景起点的秒数。两种写法：
  - **合成**：`{ "type": "swish", "at": 1.2, "dur": 0.45, "gain": 0.8 }`。可配 `dur / dir / size / pan / gain / keep / cut`，细粒度合成参数放在 `params` 对象里；不需要配置 BGM generator，音效可独立生成。
  - **录音**：`{ "name": "common-keyboard-loop", "at": 0, "volume": 0.6 }`。`name` 来自 `assets/sfx/manifest.json` **且该文件必须真实存在**，`volume` 0–1。
- 完整配方、常用录音键、`params` 与内联配乐写法见 [audio.md](audio.md)。程序化事件用 `gain`，文件事件用 `volume`，别混。
- ⚠️ 录音只认 `assets/sfx/manifest.json`（精简到 14 条，全部有真实文件）。历史全表在 `assets/sfx/manifest.full.json`（74 条），**不要从 full 表取名字**——那些条目大多没有对应文件，引用了不播也不报错。不确定时优先用合成 `type`（见 [audio.md](audio.md)），不依赖文件。

## 画幅

`format` 当前只支持 `1920×1080@30` 与 `1080×1920@30`，`fps` 固定为 30，不接受任意分辨率或帧率。

- 用户未说明画幅时，默认使用横屏 `1920×1080`。
- 用户只说“竖屏 / 手机观看 / 抖音 / 视频号”等且未指定尺寸时，使用 `1080×1920`。
- 用户明确指定这两个尺寸之一时，按其要求设置 `format.w / h`。
- params 模板还应遵循各自文档中已经验证的画幅要求。

## code 场景：setup 与 code

- `mode: "code"` 的 recipe 当前为 `general`：每场必须写非空 `scene.code`，不能写 `scene.params`。
- `scene.code` 是逐帧绘制函数体，可以是字符串或字符串数组（数组按换行拼接），上限 50000 字符。所有动画必须由 `api.t`、输入资源和固定 seed 决定。
- `scene.setup` 可选，类型与长度限制和 `code` 相同。它在进入场景时执行一次，位于逐帧 draw 之外；其中声明的变量、创建的几何体 / 材质 / 离屏缓冲等可由 `code` 闭包捕获。普通 Canvas 场景不需要 setup，也不要在 setup 里依赖只在某一帧成立的状态。
- 用 Three 时在 setup 中调用 `api.three()`；不要把 `api.three()` 放进逐帧 `code`。
- `setup` 与 `code` 都会做禁用 API、资源引用和代码长度扫描。
- params 场只写 `scene.params`，不能写 `scene.code` / `scene.resources` / `scene.setup`。参数键与类型由所选 recipe 的参数契约决定；必填缺失、类型不符、超出 `maxChars` / `maxItems` 都会在编译期报 `PARAM_*`。

## 资源

`scene.resources` 共四种 `type`：`font` / `image` / `video` / `data`，只属于 code 场。

- **font** 写 manifest 键：`{ "type": "font", "name": "sans-400" }`。`src` 由编译期补齐，手写 `src` 会报错；键从 `assets/fonts/manifest.json` 选，`desc` 是选型依据。本场用到 `TT.text` 却没声明任何 font 资源会报 `SCENE_FONTS_MISSING`。
- `image` / `video` / `data` 直接写 `src`，不进 manifest。skill 自带素材写 `skill:assets/…`；本片自己的素材放进 composition 同级的 `media/`，写 `job:media/<file>`。视频资源可另写非负 `start` 源内偏移。
- **data 资源**是通用文件容器：`{ "type": "data", "name": "vase", "src": "job:media/vase.glb" }`，文件放到 `out/media/`（素材输入位，不算生成物），用 `api.data(name)` 读取。引擎只把文件读成原始字节（`Uint8Array`）、按 src 缓存，不解析也不解码；文本自己 `new TextDecoder().decode(...)`，二进制（glb/hdr/ktx2）自己按格式解析。解析放在 `scene` 顶层做一次并缓存，不要每帧 parse。大素材应走 data 外置，不要塞进 `scene.code`。

## 顶层 uses

顶层只允许 `recipe / format / meta / scenes / uses`。`uses` 只支持可选的 `captions` 与 `audio`：

- `uses.captions` 选择本片字幕样式或完整字幕配置；不写且 recipe 也没有 `captions` 时不渲染字幕。CLI `--captions` 优先级最高，详见 `references/captions.md`。
- `uses.audio` 是音频配置覆盖，字段与 `recipe.audio` 相同。它对 `recipe.audio` 做**顶层浅合并**：例如只写 `{ "volume": 0.2 }` 会保留 recipe 的其他顶层音频字段；若写 `duck`，整个 `duck` 对象替换原值，不做递归合并。general 未配置 recipe.audio 时，`uses.audio` 就是本片的音频配置。内联 `score / sounds` 与常用音效见 [audio.md](audio.md)。
- **响度不是母带可调项**：不做响度归一化、动态压缩或 FFmpeg 后处理。觉得成片偏轻就换更响的 TTS 音色 / 供应商，不要靠额外增益或手工混音解决；旁白与配乐的相对关系由 `duck` 决定。
- `recipe` 决定内容模式与可选默认值；不要为了换一种画风去寻找已退出运行时的旧 code recipe。
