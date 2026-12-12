# 音效与配乐

声音来源只有两类：**录制文件**与**代码合成**。每条音效在 `scene.sfx` 中显式声明；不写就不响，也不会自动套用某个 chronicle / blackgold 风格预设。

## 音效和画面必须共用一个时间源

音效是画面的声音，不是独立铺在轴上的节奏点。`scene.sfx[].at` **不要写成画面之外另算的一套裸数字**——那样旁白一改、画面节奏一调，声音就和画面对不上。正确做法：把画面里要用到的关键时刻提成具名锚点，画面的 `seg(T, a, b)` 和音效的 `at` 引用同一份常量。

用 build 脚本拼接 `scenes/*.js` 的工程，在场景模块顶部导出一张锚点表，两处共用：

```js
const CUE = {
  glyph: 0.3,   // tick(t) 字形浮现
  rain: 11.0,   // 数字雨切入
  ring: 16.8    // 雨丝闭合成环
};

const code = String.raw`... seg(T, ${CUE.glyph}, 1.0) ...`;  // 画面用锚点

module.exports = {
  sfx: [
    { type: 'tick', at: CUE.glyph },   // 音效复用同一锚点
    { type: 'swell', at: CUE.rain },
    { type: 'boom', at: CUE.ring }
  ],
  code
};
```

直接手写 `storyboard.json` 时没有模块变量，可把锚点作为 `code` 顶部的 `const CUE = {...}`，`sfx.at` 仍填相同数值并加 `// CUE.xxx` 注释对齐——关键是这些数字只在一处定义、改动同步，不要在画面和 sfx 里各维护一套。

**密度**：只在画面确有动作的时刻出声。一个 15–20 秒的场通常 3–6 条足够；连发的 `tick` / `key` / `drop`（每 1–2 秒一条）是非画面驱动的填充音，应删掉。静段没有画面动作时保持安静，不要为"填满"补音效。

## 录制音效

用 `name` 选择运行时 manifest 中的真实音频：

```json
{ "name": "common-keyboard-loop", "at": 0, "volume": 0.6 }
```

当前常用核心集：

- 打字：`common-keyboard-loop`
- 快门：`common-camera-shutter`
- 鼠标 / 点击：`common-mouse-click`
- 弹入 / 滑入 / 数字：`common-pop`、`common-swipe`、`common-tick-up`
- 短呼啸：`common-whoosh`
- 低频落地：`common-impact-bass`、`common-impact-soft`
- 转场：`transition-whoosh-short`、`transition-whoosh-long`、`transition-soft`、`transition-swish`
- 摩擦：`foley-rub`

完整历史清单保留在 `assets/sfx/manifest.full.json`。使用录音前确认文件实际存在；不要引用只在历史清单里出现的名称。

## 代码合成音效

用 `type` 选择合成配方，`at` 是场内相对秒数：

```json
{ "type": "swish", "at": 1.2, "dur": 0.45, "gain": 0.8, "dir": 1 }
```

需要更细的音色控制时写 `params`：

```json
{
  "type": "paper",
  "at": 3.4,
  "dur": 0.35,
  "params": { "bright": 3200, "grain": 0.6, "shape": "arc" }
}
```

常用配方：

| 需求 | type | 常用参数 |
|---|---|---|
| 转场气流 | `swish` | `dur / from / to / color / q / shape` |
| 纸张、翻页、揉搓 | `paper`、`fold`、`rustle`、`crease` | `dur / bright / grain / crack / flap / density` |
| 相机机械声 | `shutter` | `gap / ring / tone` |
| 低频撞击 | `thud`、`impact`、`boom` | `freq / decay / felt / body / crack / noise` |
| 点击、打字、计数 | `click`、`key`、`tick`、`pop`、`blip` | `freq / bright / body / noise / tone` |
| 上升、扫频 | `riser`、`whir`、`film` | `dur / from / to / q / tonal` |
| 玻璃、金属、亮点 | `glass`、`glint` | `note / dur / count / decay` |
| 环境底噪 | `roomtone`、`crackle` | `dur / bright / hum` |

也可以使用语义别名 `whoosh / impact / boom / riser / click / type / tick / pop / shutter`，它们会映射到通用配方。`gain` 为 0–3；`pan` 为 -1（左）到 1（右）；`dir` 产生方向声像运动；`size` 影响低频与响度；`keep: true` 可避免旁白期间被压低或丢弃。

事件也可用 `cue` + `offset` 对齐旁白字符 / 句子。`cut: true` 表示该音效属于快速剪辑段落，不参与“音效过密”警告。

**只需要音效时，不需要配置 BGM generator。** 构建会独立生成一条 effects 音轨。

## 内联配乐

`generator: "score"` 时必须在 `uses.audio.score` 显式提供谱，不再有默认 chronicle：

```json
{
  "generator": "score",
  "bpm": 120,
  "score": {
    "key": "D minor",
    "chords": { "1": ["Dm", "Bb"], "2": ["Dm", "F", "C"] },
    "motif": "D5:1 F5:.5 A5:.5 C6:1 | F5:1 E5:.5 D5:.5 A4:2",
    "parts": [
      { "name": "pulse", "synth": "kick", "pattern": "x.......x.......", "gain": 0.4 },
      { "name": "arp", "synth": "pluck", "play": "arp", "octave": 5, "gain": 0.08 }
    ]
  }
}
```

`score.parts` 必须是非空数组。可按需提供 `sounds / space / ambience / vary / hit / rise / logo` 覆盖通用音效设计；没有写 `hit / rise / logo` 时不会自动添加章节重击、上升或结尾 Logo 音。

`generator: "bgm"` 是另一条算法配乐入口，必须显式给 `style`。旁白 TTS、字幕 cue 与 duck 仍走独立的原生链路。

完整谱例见 `examples/audio/blackgold/` 与 `examples/audio/chronicle/`；它们只是数据范例，不是运行时 preset 名称。
