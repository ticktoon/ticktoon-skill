# Captions · 字幕样式 kit

字幕是可选公共能力，由**公共排版层 + 六个绘制样式与 `none`** 组成。recipe 或 storyboard 选择样式和参数；字体解析、逐字时间轴、多行量测、位置、安全区、淡入淡出和主体避让都由 `TT.captionKit` 统一处理。general 默认不绑定字幕样式；不写 `uses.captions`、CLI `--captions` 或 recipe `captions` 时不生成字幕。

字幕使用旁白产生的 cue 和 `chars[].start/end`，在场景元素之后绘制，不进入相机变换。横屏 `1920×1080` 与竖屏 `1080×1920` 共用同一套逻辑坐标规则。

两条边界：

- **不要在 `scene.code` 里自绘字幕**。有 `narration` 就一定有 cue（含逐字时间），自绘等于同时放弃逐字、字体解析、安全框与主体避让，还会和 kit 字幕叠成两层。
- **跨场转场会裁掉后一场的头部**，该场的 cue 与 `chars[]` 已按被借走的时长同步前移，字幕不会滞后；这是编译期行为，不需要在场景里做补偿。

## 快速使用

`uses.captions` 可以是样式 ID：

```json
{
  "uses": {
    "captions": "perchar"
  }
}
```

也可以是参数对象；未填参数使用样式与平台默认值：

```json
{
  "uses": {
    "captions": {
      "style": "collage",
      "font": "sans-900",
      "band": true,
      "at": "auto",
      "size": 1.0
    }
  }
}
```

CLI 的 `--captions` 会覆盖 recipe 设置，既接受 ID，也接受 JSON 对象：

```bash
node "$SKILL_DIR/platform/cli.mjs" build --dir output/caption-kit/styles/perchar \
  --captions '{"style":"collage","at":{"x":0.66,"y":0.43},"size":1.25,"maxWidth":0.30}'

node "$SKILL_DIR/platform/cli.mjs" stills 1.4 2.2 \
  --dir output/caption-kit/styles/perchar \
  --captions collage
```

配置来源优先级为 **CLI `--captions` → storyboard `uses.captions` → recipe `captions`**。高优先级配置整体替代低优先级配置，不是把对象逐字段深合并；所选对象内部未提供的字段使用样式与平台默认值。

## 六种样式

| ID | 视觉特征 | 适合内容 | 常用参数 |
|---|---|---|---|
| `plain` | 默认无底色，白字配深色描边和柔和阴影，可放在任意位置 | 实拍、插画、需要露出画面的短视频 | `at`、`stroke`、`shadow`、`color`、`band`、`padding` |
| `perchar` | 圆角背衬跟随实际文本宽度，逐字字幕：未读字弱化，已读字点亮 | 新闻、播报、数据和正式说明 | `background`、`color`、`align`、`band` |
| `karaoke` | 已读字变白，当前字使用高亮色并放大到 1.12 倍 | 叙事、历史、歌曲和跟读 | `highlight`、`background`、`color` |
| `collage` | 每字独立色块，色板循环，确定性错位、逐字回弹和最大 ±6° 微旋转；多行有不同横向偏移 | 社交视频、拼贴插画、生活方式和活泼标题 | `palette`、`seed`、`rotation`、`maxWidth`、`avoid` |
| `vertical` | 字从上到下，列从右到左，逐字显现 | 水墨、国风、诗词和东方美学 | `font`、`maxHeight`、`at`、`color`、`band` |
| `tornpaper` | 白色手撕纸背衬，带柔和投影；上下撕边平缓，纸纤维按 `seed` 固定；左上角斜置 accent 胶带；未读字默认黑色，点亮后使用独立 highlight 深绿色，默认江城圆体 | 手账、生活记录、报刊剪贴和轻松叙事 | `background`、`accent`、`color`、`seed`、`band` |

`collage` 的色块是字形设计本身，不受 `band: false` 抑制。其色块前景色默认按背景亮度自动选择；单色 `palette` 时可用 `color` 指定文字颜色。随机偏移由字符序号与 `seed` 哈希得到，不使用 `Math.random()`，同一输入可重复渲染。

`perchar` 的四周留白来自盒型的 `padX: 34 / padY: 14`，不是额外加的 padding；即使 `band: false` 关闭背衬，文字仍保留这段留白。`plain` 的背衬内边距为 `28 / 14`，只有 `band: true` 时才会看到底色和留白。

## 参数 schema

### 通用参数

| 参数 | 类型 / 范围 | 默认值 | 说明 |
|---|---|---|---|
| `style` | 六样式 ID 或 `none`（关闭字幕） | `perchar` | 对象形式时指定样式 |
| `font` | `assets/fonts/manifest.json` 的字体键 | 随样式 | 见下方字体表；直接写键，如 `JiangChengYuanTi`，没有角色层 |
| `size` | number，`0.5–2.0` | `1` | 相对 recipe `captions.baseSize` 的倍率 |
| `at` | `bottom` / `top` / `center` / `auto` / `{x,y}` | 随样式 | 字幕整体位置 |
| `band` | boolean | 随样式 | 是否绘制该样式的整体背衬；`collage` 例外 |
| `maxWidth` | positive number | 安全区宽度 | `<=1` 为画宽比例，`>1` 为逻辑像素；控制横排折行 |
| `maxHeight` | positive number | 竖排默认画高的 56%，再受安全区约束 | `<=1` 为画高比例，`>1` 为逻辑像素；控制竖排列高 |
| `align` | `left` / `center` / `right` | 随样式，通常 `center` | 文字在背衬内的对齐方式 |
| `lineHeight` | positive number | recipe `captions.lineHeight` 或样式值，通常 `1.24` | 相对字号的行距 / 列距倍率 |
| `padding` | 非负 number 或 `[x,y]` | 样式内边距 | 相对字号的倍率；数字表示 XY 相同，数组分别覆盖 X/Y |
| `avoid` | 归一化矩形数组 | `[]` | `auto` 排位时的额外主体障碍，见“主体避让” |
| `color` | CSS 颜色字符串 | 随样式 | 主文字颜色 |
| `background` | CSS 颜色字符串 | 随样式 | 整体背衬颜色 |
| `accent` | CSS 颜色字符串 | `tornpaper: #9FD4BD` | `tornpaper` 左上角斜置色块 |
| `highlight` | CSS 颜色字符串 | `karaoke: #FFD166`；`tornpaper: #1F6F54` | 当前字、点亮文字或荧光笔高亮 |
| `palette` | 非空 CSS 颜色字符串数组 | collage 六色色板 | 逐字循环的独立色块颜色 |
| `seed` | integer | `17` | collage 确定性错位、块尺寸和旋转的种子 |
| `rotation` | number，`0–6` | `6` | collage 最大绝对旋转角度；`0` 关闭旋转 |
| `tracking` | number，`0–0.5` | `0.12` | collage 相邻色块槽位的间隙，相对字号的倍率；推进量已含旋转外接盒，建议 `0.08–0.16` |
| `shadow` | CSS 颜色字符串 | `rgba(0,0,0,0.42)` | plain 阴影颜色 |
| `stroke` | CSS 颜色字符串，或 `none` | `rgba(10,15,20,0.86)` | plain 描边；`none` 关闭描边 |

各样式的 `font / at / band` 默认值：

| 样式 | font | at | band |
|---|---|---|---|
| `plain` | `sans-900` | `bottom` | `false` |
| `perchar` | `sans-900` | `bottom` | `true` |
| `karaoke` | `sans-900` | `bottom` | `true` |
| `collage` | `sans-900` | `auto` | `true` |
| `vertical` | `WenYuanSerifSC-Bold` | `auto` | `false` |
| `tornpaper` | `JiangChengYuanTi` | `bottom` | `true` |

未识别参数、未知样式或字体、越界的 `size` / `rotation`、非法位置等会在 schema 阶段报错，不会静默回退成另一种字幕。

### 文本与时间

- 普通文本按实际 `measureText()` 宽度折行；字符 `\n` 强制换行。
- 竖排按 `maxHeight` 分列，新列放在前一列左侧。
- 每个字符都有独立 `start / end`。若源 cue 没有字符时间轴，kit 会在 cue 时长内均匀补齐。
- 样式可决定未读、已读和当前字的颜色、透明度与弹出方式；公共层负责 cue 整体淡入淡出。

## 位置与安全区

`at` 的所有形式都基于**整个字幕盒**，而不是某一行或某个字符。

| 值 | 含义 |
|---|---|
| `bottom` | 水平居中，顶部从 `captions.top` 开始；未配置时平台默认 `0.78H` |
| `top` | 水平居中，贴安全区顶部 |
| `center` | 画面中心 |
| `auto` | 从九个候选位置中选择与主体障碍重叠最少的位置 |
| `{ "x": 0.66, "y": 0.43 }` | 字幕盒中心的归一化坐标；`(0,0)` 为左上，`(1,1)` 为右下 |

所有位置都会被 `recipe.rules.safeMargin`（未配置时使用平台默认值 `0.055`）约束在画面安全区内。归一化坐标同时适用于横屏和竖屏，不需要分别写像素值。显式坐标是固定构图指令；`avoid` 的自动评分只在 `at: "auto"` 时进行，因此指定坐标时仍应把字幕放在主体之外。

## 主体避让

障碍只有一处来源：`options.avoid`，即 recipe / `uses.captions` 显式给出的归一化矩形。场景代码和 params 模板不向字幕层提交结构化避障区；`at: "auto"` 时如果没有 `avoid`，九个候选点按顺序取第一个能放进安全区的位置。

`at: "auto"` 依赖 recipe 自己知道主体在哪。全幅画面（code 场铺满整帧、params 模板铺满整帧）没有可避让的主体框，应改用明确的 `at` 或给出 `avoid`。

显式避障示例：

```json
{
  "style": "collage",
  "at": "auto",
  "avoid": [
    [0, 0.12, 0.39, 0.88],
    { "x": 0.72, "y": 0.10, "w": 0.18, "h": 0.30 }
  ]
}
```

数组和对象均表示 `[x, y, w, h]` / `{x,y,w,h}`，数值为画宽、画高比例。

## 字幕字体

`font` 直接写 `assets/fonts/manifest.json` 的键，没有角色层。字幕字体是独立资源：只要 `captions.font` 指定的文件，`emit` 就会加载它，与场景代码、模板用没用到同一款字体无关。不写 `font` 时用样式默认键；写了 manifest 里不存在的键会在 schema 阶段报 `CAPTION_FONT_UNKNOWN`。

| manifest 键 | 字体真实 family | 文件 | 字重与用途 |
|---|---|---|---|
| `sans-900` | DingTalkJinBuTi | `DingTalk-JinBuTi.woff2` | 900；默认主字幕，紧凑有力 |
| `sans-700` | WenYuanSansSC | `WenYuanSansSC-Bold.woff2` | 700；小标题与关键词，比默认字幕略轻 |
| `sans-400` | WenYuanSansSC | `WenYuanSansSC-Medium.woff2` | 400；长句与信息型字幕，阅读更稳 |
| `WenYuanSerifSC-Bold` | WenYuanSerifSC | `WYST_BOLD.woff2` | 700；宋体，vertical 与国风字幕默认 |
| `JiangChengYuanTi` | JiangChengYuanTi | `江城圆体.woff2` | 400；柔和圆体，tornpaper 默认 |
| `ZTZiYouTi` | ZTZiYouTi | `ZTZYT.woff2` | 400；自由手写质感，适合海报短标题、情绪强调字 |
| `ZTYueDongHei` | ZTYueDongHei | `ZTYDH.woff2` | 400；海报型强调字幕 |
| `MaokenAssortedSans` | MaokenAssortedSans | `MKSJH.woff2` | 400；不规则字面，适合剪报拼贴 |
| `DouYinMeiHaoTi` | DouYinMeiHaoTi | `DYMHT.woff2` | 400；活泼标题字 |
| `QianTuBiFengShouXie` | QianTuBiFengShouXie | `QTBFSXT.woff2` | 400；笔锋手写，适合国风题款 |
| `TsangerYuMo` | TsangerYuMo | `CEYM-W02.woff2` | 400；毛笔墨韵，适合水墨题款与东方情绪标题 |
| `TsangerShuYuan` | TsangerShuYuan | `CESYT03.woff2` | 400；圆润舒展，适合轻松日常与亲和标题 |
| `StarLovePencil` | StarLovePencil | `ZZJZDB.woff2` | 400；自动铅笔手写感，适合手账、圈注与草稿 |

资源键与 FontFace 族名一律用 manifest 键；manifest 的 `family` 只做说明，不写进 `captions.font`。
