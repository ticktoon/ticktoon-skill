# footage · 实拍压字

横屏 `1920×1080@30` 的实拍短片：视频满幅 cover，叠加暗色渐变、一至两行压屏短句、来源、章节进度和逐字旁白字幕。

## 参数结构

`recipe.json` 的每个 `scenes[]` 是一段素材：

```json
{
  "id": "s01",
  "narration": "可选旁白；有旁白时时长由 TTS + 首尾留白决定",
  "targetDuration": 6,
  "params": {
    "src": "本地视频路径，或先保留 pexels: 查询",
    "start": 0,
    "title": "第一行\n第二行",
    "kicker": "章节名",
    "keywords": ["检索意图", "高亮词"],
    "credit": "auto"
  }
}
```

- `title`：必填，用 `\n` 主动断行，最多三行；过长时按词折行再缩字号。中文 ≤28 字、英文 ≤40 字符。强调交给 `keywords`，标题里不要写 `*`（那是突发新闻卡的高亮语法，这里会原样印出来）。
- `kicker`：必填，同时作为底部章节名。
- `keywords`：可选，最多 4 个；命中的文字用暗红色强调。
- `credit`：署名，写在底部左侧；`auto` 由 `assets fetch` 回填成 `PEXELS / 作者名`，本地素材写实际来源，留空则不显示。页面右上角没有固定标签，「REAL FOOTAGE / PEXELS」那类字样不会自动出现。
- `start`：源视频起始秒，默认 0。
- 不写 `code`、`setup` 或额外视觉字段。

## 素材获取

本地视频可直接生成。使用 Pexels 时先确认 `PEXELS_API_KEY` 已配置（`node scripts/auth.mjs` 查看）：

```bash
tt new <dir> --recipe footage --no-generate
tt assets fetch --dir <dir>
tt generate --dir <dir>
```

`assets fetch` 会把下载视频临时缓存到 `out/media/`，将 `params.src` 改写为项目相对路径，并把作者、原页、授权和下载地址清单保存到 `assets/video/pexels-manifest.json`。生成器再把视频复制到标准 `assets/video/`、写入 3.0 资源声明，并把 `recipe.json` 的 `params.src` 规范化为 `assets/video/...`。因此生成成功后 `out/media/` 可以删除，再次 `generate` 不再依赖它。

自动选片是「够长里最短的那条」，不一定配得上文案。检索的预览图看过、认定某一条之后，把 `src` 写成 `pexels:<英文查询>#<id>` 锁定它（例如 `pexels:cleanroom corridor#9574012`）；同样会走下载、缓存、manifest 与署名回填。

## 生成、字幕与审查

```bash
tt generate --dir <dir>
cd <dir>
npm run check
```

这是确定性模板，不需要常规 `sheet` / `shot` 巡检；`npm run check` 通过后，按 SKILL 的工作台规则把 Studio 预览交给用户，由用户在工作台查看并点击导出按钮导出 MP4；只有用户明确要求导出 MP4 时，才执行 `npx ticktoon render --out out/film.mp4`。只有排查具体模板错误时，才按需定点截图。

TTS 音频、BGM、cues 和逐字 `chars` 写入 `timeline.json`。生成的 `scenes/captions.ts` 用 `api.cues` 画逐字字幕：字号、行距、位置、字色都读 `captions` 段（`baseSize` / `lineHeight` / `top` / `maxWidth` / `color`），超宽时按空格断行，西文不会把单词劈成两半，中文照旧按字排。cue 分段同样只在空格处切，不会出现 `the crane` / `s waiting` 这种断词。需要严格复现时保留 `.ticktoon/recipe/tts/` 缓存，并记录视频来源与授权。
