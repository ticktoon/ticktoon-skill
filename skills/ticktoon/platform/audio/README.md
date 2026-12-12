# 生成式音频

`platform/audio` 将时间轴、旁白 cue 与场景音效事件转换为 PCM，并在 Node 构建期合成 WAV。零音频采样依赖；真实录制 SFX 由 `assets/sfx` 的另一条 `name` 事件链负责。

## 结构

- `upstream/music.mjs`：score 合成器、谱解析、混音与 voice duck。
- `upstream/sound.mjs`：30 个音效配方、分层、变体、空间混响与环境底噪。
- `upstream/bgm.mjs`：轻量算法 BGM。
- `index.mjs`：Ticktoon plan → 音频事件；内联 `score / sounds` 入口、内容哈希缓存和总线限幅。
- `presets/` 已移除；`chronicle`、`blackgold` 的完整谱与声音设计迁至 `examples/audio/`，只作数据范例。

## 入口规则

- `generator: "score"`：必须显式提供 `audio.score.parts`，不回退 chronicle。
- `generator: "bgm"`：必须显式提供 `audio.style`。
- 没有 `generator` 但存在 `type` 生成事件：只渲染 effects 音轨，可独立使用。
- 没有任何生成事件时返回 `null`，静态录音仍由 composition 的 `audio[]` 播放。
- `sounds / space / ambience / vary / hit / rise / logo` 都是当前作品的显式数据；不按中文场景名猜 energy、hit 或结尾 Logo。

缓存 key 哈希完整 `audio` 配置与 plan，修改谱、音色或事件参数会生成新 WAV。渲染后由 `master()` 做软限幅；不引入 FFmpeg 或外部解码库。

Agent 使用说明见 `skills/ticktoon/references/audio.md`。
