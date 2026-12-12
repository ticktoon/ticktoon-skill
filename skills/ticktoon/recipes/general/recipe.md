# general · 通用创作（默认）

这是唯一的通用 code 运行时 recipe。它只提供编译、资源、配音、字幕、音频、转场、预览和导出能力，不提供审美 `rules`，也不规定构图、字体层级、配色或叙事结构。

## 技术边界

- 场景使用 `ctx`、`api` 和声明的资源绘制；`TT` 与其他公共 kit 按需使用，不是必选风格。
- 图片、字体、视频和 data 必须在 `scene.resources` 中声明。
- 可选 `scene.setup` 在场景进入时执行一次，其变量可被逐帧 `scene.code` 捕获；Three 图层同样在 setup 中创建，在 code 中更新和绘制。
- 所有画面由输入、`api.t` 和固定 seed 决定；禁止墙钟、网络、DOM 和无种子随机。
- 需要旁白时使用现有 TTS 链路；字幕是可选能力，通过 `uses.captions` 或 `--captions` 选择。音频同样可选，`uses.audio` 对 recipe.audio 做顶层浅覆盖。
- 转场只使用公共预设；是否使用由场景需要决定。
- 画幅默认 `1920×1080@30`；用户只说竖屏且未指定尺寸时使用 `1080×1920@30`。当前不开放其他分辨率或帧率。

完整字段见 `references/storyboard.md`、`references/authoring-code.md` 与 `references/` 中实际需要的 kit 文档。
