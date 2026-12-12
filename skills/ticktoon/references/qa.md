# 定点排障与编译回归

画面好坏由人在 Preview Studio 审片判断。创作流程不做抽帧联系表，也不靠读图自动改片——看图判断容易误判，把好的改坏。本文件只保留两类**非创作必经**的工具：用户指定时刻的定点排障、导出前的编译回归。

## 定点排障

只有用户指定时刻，或用户已确认具体缺陷、需要该时刻的布局凭据时，才运行：

```bash
node "$SKILL_DIR/platform/cli.mjs" stills 5.6 --dir <dir>
node "$SKILL_DIR/platform/cli.mjs" probe --t 5.6 --dir <dir>
```

- `stills` 输出指定时刻的完整 PNG 和布局凭据。
- `probe` 输出该时刻的文字、墨迹、安全框和字幕带等信息。
- 文字与墨迹是两类凭据：`fillText` 进入文字记录，不代替笔迹 / 图形的 ink 范围。
- 字幕带位置由 `uses.captions.at` 和样式决定；主体是否压入字幕带以实际字幕框或 probe 为准。

不要为反复确认构图、入场透明度或稳定帧而追加 `stills` / `probe`；这些是定点证据，不是每片必跑的检查。禁止用 FFmpeg 抽帧，禁止先导出 MP4 再截图检查。

## 编译回归

```bash
node "$SKILL_DIR/platform/cli.mjs" det --twice --dir <dir>
```

`det` 比较规范化 composition 的指纹，两次应一致；它不保证像素或 MP4 字节一致。带 `--tts` 的首次构建不作为严格同输入双编译。`det` 用于用户明确要求导出前的检查或编译回归，不是每次改稿都要执行。错误对照见 [troubleshooting.md](troubleshooting.md)。
