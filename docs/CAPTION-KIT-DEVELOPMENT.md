# 字幕 kit 开发与维护

本文面向新增字幕样式、修改公共排版层和维护演示的开发者。Agent 使用样式与参数只需读 `skills/ticktoon/references/captions.md`。

```text
uses.captions / recipe.captions / CLI --captions
                ↓
platform/compile/captions.mjs       校验、默认值、字体资源
                ↓
platform/kit/captions/core.js       公共排版与避障模型
                ↓
platform/kit/captions/styles/*.js   各样式只负责盒型参数与绘制
```

## 添加新样式

只需新增 `platform/kit/captions/styles/pill.js`。catalog 会按文件名自动注册 `pill`，不需要修改 emit、字体加载、cue 计划或位置代码。

```js
/** pill：只定义盒型和绘制；排版、逐字坐标、位置与淡出全部来自 kit。 */
(() => {
  CAPTIONS.pill = (c) => TT.captionKit.render(c, {
    padX: 28,
    padY: 12,
    fadeIn: 0.12,
    fadeOut: 0.12,
  }, (m) => {
    const { ctx, o, f, rect } = m;
    ctx.fillStyle = o.background || 'rgba(12,18,24,0.88)';
    TT.captionKit.rounded(ctx, rect.x, rect.y, rect.w, rect.h, rect.h / 2);
    ctx.fillStyle = o.color || '#FFFFFF';
    TT.captionKit.eachChar(m, (ch) => {
      if (c.sceneT < ch.start) return;
      ctx.fillText(ch.text, ch.x, ch.baseline);
    });
  });
})();
```

如需不同的默认 `font / at / band`，在 `platform/compile/captions.mjs` 的 `CAPTION_STYLE_DEFAULTS` 加一项即可。若需要新公共参数，再在同一文件的 `COMMON_KEYS` 和校验中加入契约。

`TT.captionKit.render(c, spec, draw)` 的 `draw(model)` 常用字段：

| 字段 | 内容 |
|---|---|
| `c` / `ctx` / `o` | 调用上下文、canvas context、归一化后的字幕参数 |
| `cue` / `t` / `alpha` | 当前 cue、cue 内时间、整体包络透明度 |
| `f` | 已解析字体，含 `css`、`size`、`ascent` |
| `lines` | 行或竖排列；每项含 `chars`、`x`、`y`、`width`、`index` |
| `rect` | 完成安全区和位置解析后的字幕盒 |
| `originX` / `originY` / `lineHeight` | 内容原点与行 / 列距 |
| `contentW` / `contentH` / `padX` / `padY` | 内容尺寸与内边距 |
| `vertical` | 是否竖排 |

字符对象含 `text`、`start`、`end`、`w`、`x`、`y`、`baseline`、`index` 和 `line`。公共 helper 包括 `eachChar`、`rounded`、`inkFor`、`noise` 和 `clamp`。样式不应重新实现字体选择、文本折行、safe area、`auto` 避障或 cue 包络。

## 演示与验收

六样式同文本演示使用同一句“字幕跟着声音，逐字亮起来。”；每段时长由 narration 与 pacing 决定，左上角标注样式名。

```bash
# 通过真实 buildProject 分别构建六段，再合并 composition；演示不请求 TTS。
node scripts/demos/build-caption-kit.mjs

# 浏览器 compositor 导出 MP4（按需执行）。
node platform/cli.mjs export --dir output/caption-kit/project -o output/caption-kit/video.mp4

# 各段中间帧，用于逐样式检查版式与安全区。
node scripts/snapshot.mjs output/caption-kit/project/out/composition.json \
  --shots -o output/caption-kit/stills

# 全量 recipe 回归。
node "$SKILL_DIR/platform/cli.mjs" recipe audit
```

产物位置：

- `output/caption-kit/project/out/composition.json`：六样式同文本对照工程。
- `output/caption-kit/styles/<style>/storyboard.json`：各样式单场源工程。
- `output/caption-kit/stills/`：按合成时间抽出的检查帧。
- `output/caption-kit/video.mp4`：仅在执行 render 后生成。
