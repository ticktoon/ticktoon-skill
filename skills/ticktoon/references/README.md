# 运行时参考索引

这里只放 Agent 创作时直接查阅的能力与流程。架构、编译器、recipe 扩展、kit 注册与演示回归属于开发文档，位于仓库 `docs/`，不进入常规读取路径。

| 什么时候读 | 文档 |
|---|---|
| 写或修改 storyboard | [storyboard.md](storyboard.md) |
| 写 Canvas / Three、资源、随机与确定性逻辑 | [authoring-code.md](authoring-code.md) |
| 使用相机、安全框、preimage | [geom.md](geom.md) |
| 使用音效、录制素材、合成配乐或配置 `uses.audio` | [audio.md](audio.md) |
| 使用字幕或配置 `uses.captions` | [captions.md](captions.md) |
| 设计场间转场 | [transition.md](transition.md) |
| 使用笔迹、标注、舞台、图表、进度或新闻背景 | [pen.md](pen.md)、[mark.md](mark.md)、[board.md](board.md)、[chart.md](chart.md)、[progress.md](progress.md)、[newsbg.md](newsbg.md) |
| 检索实拍或在线图片 / 图标 | [pexels.md](pexels.md)、[web-assets.md](web-assets.md) |
| 定点查看布局凭据或做编译回归 | [qa.md](qa.md) |
| 构建失败或画面问题排查 | [troubleshooting.md](troubleshooting.md) |
| 预览、圈注、反馈改稿、TTS 与导出 | [iterate.md](iterate.md) |

params recipe 的参数和固定视觉说明只读对应 `recipes/<id>/recipe.md` 与 skeleton；general 的 `recipe.md` 只有简短技术边界。不要预读其他 recipe。
