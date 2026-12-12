# 编译与画面问题排查

构建失败时先看 `tt build` 输出的场景、源码位置和修复提示。下面只列需要进一步判断的症状。

| 症状 | 先检查 | 处理 |
|---|---|---|
| 使用了禁用 API | `CODE_FORBIDDEN_API` | 按 `authoring-code.md` 的替代表改用 `ctx`、`api` 或资源 |
| 语法错误、重复声明、名字未定义 | `CODE_SYNTAX_ERROR` / `CODE_UNDEFINED_IDENTIFIER` | 按报告中的 setup / code 行号修正 |
| 无界循环风险 | `CODE_LOOP_RISK`（should） | 改成有确定上界的 `for` |
| 图片、视频或 data 读不到 | `CODE_RESOURCE_MISSING` | 在本场 `resources` 声明同名资源 |
| code 类型、空值或长度不对 | `SCENE_CODE_TYPE` / `SCENE_CODE_EMPTY` / `SCENE_CODE_TOO_LONG` | 使用字符串或字符串数组，单个字段不超过 50000 字符 |
| 场景字段拼错 | `SCENE_UNKNOWN_KEY` | 删除未知键；可用字段以 `storyboard.md` 为准 |
| narration 和 duration 同时写 | `SCENE_DURATION_CONFLICT` | 二选一；旁白场需要锁定画面时长时用 `targetDuration` |
| 旁白比目标时长长 | `NARRATION_OVER_TARGET` | 按提示删字，或把 `targetDuration` 调到语音需要的长度并同步调整画面 |
| 旁白场写了 targetDuration 但没有 narration | `SCENE_TARGET_NO_NARRATION` | 静默场直接写 `duration` |
| storyboard JSON 语法错 | `PROJECT_BAD_JSON` | 修 JSON 后重新 build |
| 画面没有可见墨迹 | 在 Preview Studio 审片时看到空画面 | 检查颜色 alpha、字体加载、路径和实际绘制位置 |
| 文字越界、互压或压住字幕 | 在 Preview Studio 审片看到；已确认具体缺陷时再用 `tt probe` / `tt stills` | 用 `TT.text.bbox()`、实际字幕框或 `TT.geom.preimage` 回算位置 |
| 两次编译指纹不同 | `tt det --twice` | 检查是否引入非确定性；带 `--tts` 的首次构建不作为严格同输入比较 |

画面由人在 Preview Studio 审片，不做抽帧联系表、不靠读图自动改片。`tt probe` / `tt stills` 只用于用户指定时刻或定点排障。`tt det --twice` 用于导出前检查或编译回归，不是每次改稿都必须执行。

`det` 比较规范化 composition 的指纹，不保证像素或 MP4 字节一致。定点排障与编译回归见 [qa.md](qa.md)。
