# 预览、圈注、反馈改稿与导出

## 改稿闭环

1. 用户反馈后只改 storyboard，不手改 `out/`。
2. 重新 `build` 后直接 preview，由人在预览器里审片；不跑抽帧检查，也不靠读图自动判断好坏。定点排障见 [qa.md](qa.md)。
3. `preview` 会复用全局服务、切换工程并刷新 composition；需要时可传 `--json` 获取 url / pid / composition。
4. 预览页右上角可下载当前 composition 的原始 UTF-8 JSON，用于分析或交付。

## 圈注

需要页面圈注时，打开或复用预览后启动全局唯一等待任务：

```bash
node "$SKILL_DIR/platform/cli.mjs" annotations --wait
```

等待只读全局收件箱，不绑定具体工程，也不随预览切换重启。圈注落盘后，命令返回批次及所属工程；继续修改时再建立下一次等待，导出时结束等待任务，预览服务不受影响。

处理批次时：

1. 用 `tt annotations --dir <工程> [--json]` 读最新未处理批次，`--all` 查看历史。
2. 确认数量与摘要，用 Read 打开 `images.annotatedFrame`，结合 `desc`、`t`、`clip` 定位场景。
3. 改 storyboard，重新 build → preview。
4. 处理完用 `tt annotations --dir <工程> --ack <batch>` 确认。

不要手改 `annotations/`，也不要依赖页面 `window` 事件。

## 配音与缓存

首次 build / preview 会准备真实配音，上层不传 provider。内部按环境选择火山或 Edge TTS；相同 provider、音色和文案复用 `out/tts/` 缓存。预览页在用户点击播放后同步播放画面、旁白和 BGM。

不要通过外挂音轨、静音配平或手工混音绕过原生 narration、cue 与 duck 链路。

## 导出

只有用户明确要求导出 MP4 时才执行：

```bash
node "$SKILL_DIR/platform/cli.mjs" export --dir <工程>
```

导出直接使用当前 `out/composition.json`，不重新 build / TTS / det。只有 storyboard 更新时才生成新 composition。默认使用 1× 渲染；用户明确要求更高超采样画质时才加 `--render-scale 2`。

本机普通 Chrome 可用时，不要把 `TICKTOON_CHROME_PATH` / `CHROME_PATH` 指向 Playwright 的 `chrome-headless-shell`。省略这些变量可使用普通 Chrome 和本机 GPU；只有普通 Chrome 不可用或用户明确指定时才使用 headless shell。
