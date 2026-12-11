# 画面检查与 12 格联系表

`general` 等 code 配方在 preview 前跑 `tt qa`；params 配方使用固定模板，build 后直接 preview，不跑 QA。`tt qa` 对 params 工程会自动跳过，但仍会做编译校验。

## 常规检查

```bash
node "$SKILL_DIR/platform/cli.mjs" qa --dir <dir>
```

`qa` 会进行一次轻量浏览器渲染检查，只自动判定：

- `RENDER_PAGE_ERROR`：场景执行或渲染报错；
- `QA_INK_EMPTY`：执行后没有可见墨迹。

安全框、碰撞、文字互压、字幕带、对比度、停留和时间节奏不由自动阈值判断，需要实际查看 `review/qa-sheet.png` 的 4×3 联系表。`must=0` 且联系表没有明显问题后直接打开 Preview Studio，不要继续用 `stills` 反复确认入场、稳定帧或透明度。

禁止用 FFmpeg 抽帧，也禁止先导出 MP4 再截图检查。

## 联系表怎么读

联系表是发现问题的证据，不是评分卡。按本片表达目标扫一遍：

1. 开场是否已经给出本题的视觉锚点，而不是空画面或半笔？
2. 收尾是否收住，没有残留半句话或未完成的主体？
3. 主体和文字在正常观看距离是否清楚？
4. 相邻格是否有信息或视觉推进？连续多格几乎静止时，检查节奏是否卡住。
5. 字幕、注记和主体是否被截断或突然跳到意料之外的位置？

发现具体问题后只改 storyboard，再 build 和复查。完整预览不能被联系表替代。

## 定点排障

只有用户指定时刻，或已经确认具体缺陷、需要该时刻的布局凭据时，才运行：

```bash
node "$SKILL_DIR/platform/cli.mjs" stills 5.6 --dir <dir>
node "$SKILL_DIR/platform/cli.mjs" probe --t 5.6 --dir <dir>
```

- `stills` 输出指定时刻的完整 PNG 和布局凭据。
- `probe` 输出该时刻的文字、墨迹、安全框和字幕带等信息。
- 文字与墨迹是两类凭据：`fillText` 进入文字记录，不代替笔迹 / 图形的 ink 范围。
- 字幕带位置由 `uses.captions.at` 和样式决定；主体是否压入字幕带以实际字幕框或 probe 为准。

## 导出前与编译回归

```bash
node "$SKILL_DIR/platform/cli.mjs" det --twice --dir <dir>
```

`det` 比较规范化 composition 的指纹，两次应一致；它不保证像素或 MP4 字节一致。带 `--tts` 的首次构建不作为严格同输入双编译。`det` 用于用户明确要求导出前的检查或编译回归，不是每次改稿都要执行的视觉检查。错误对照见 [troubleshooting.md](troubleshooting.md)。
