# 生成式音频专项（待启动）

> 状态：**已记录，未动手**。2026-12-11 核查完成，等宣传片镜头定稿后单独开工。
> 范围：`platform/audio/` 的**生成式**配乐与音效（DSP 合成）。
> 不包含：TTS 旁白、cue 时间、电平口径——那些在 `docs/AUDIO.md`（编译层音频链），两条链路互不依赖。

## 1. 一句话现状

引擎能力远强于它被使用的程度。`music.mjs` 有 33 个合成器、5 个曲式预设、段落能量、`stop`/`build`/`hush`、sidechain、三层人声避让；`sound.mjs` 有 30 个配方。但 `PRESETS` 只注册了纸上剧场一套，而且它是默认值——所以**任何项目开音频，不假思索拿到琵琶和锣**。

这不是"只有部分能力"，是"只有一种声音"。

## 2. 已核查事实（避免重复踩）

- **零采样**。全部 `Float32Array` + 正弦/噪声/滤波器，无音频资产。
- **"琵琶""锣"不是资产**，是参数配置：`pluck` 是 Karplus-Strong 拨弦（`music.mjs:67`，20 行），`gong` 是 5 个非谐分音（`music.mjs:79`，1 行）。
- **chronicle 只注册 14 个 type**：`wood / gong / drum / step / thud / stamp / whoosh / impact / pop / tick / click / type / riser / boom`，全部绑定纸张木头锣鼓语义。
- **黑金需要的 `crackle` / `sub808` / `digital swish` 一个都没注册**，也从未被听过。
- `scores/minimal.mjs`（120BPM 电子）和 `scores/cinematic.mjs`（92BPM 弦乐铜管）已存在，只是没接进 `PRESETS`。

## 3. 实测数据（工程 `_verify/audio/`）

| 项 | 结果 |
|---|---|
| 落点精度 | tick 钉 0.5s 网格，偏差 0→16ms，平均 8.5ms（≤ 60fps 一帧 16.7ms） |
| 渲染成本 | 120s 立体声 = 16.1s，7.5× 实时 |
| **削波** | 三层叠加 + gain1.6 + logo 同刻 → 峰值 **2.020**，918 样本超 1.0。**引擎无总线限幅** |
| 配乐重复 | `minimal` 跑 120s，59 小节只有 13 个不同小节（引擎自己 warn） |
| 混音层 | `stop`（磁带减速，pitch+tempo 同掉）、`build`（低通 300→6500）、`hush`、`gap`、sidechain、音效压音乐（att 5ms / rel 250ms）、人声三层避让（bed 8dB / busy 全静音 / sfx 6dB，按真实 cue 触发） |

**关于 `voiceRms` 的更正**：它不是 duck 的触发依据（触发用真实 cue 时间），只决定音乐绝对电平的估算基准。影响远小于"说话时压不下去"的担忧。

## 4. 三处硬编码技术债（`platform/audio/index.mjs`）

```js
// :19-21  默认预设 = 纸上剧场
PRESETS = { chronicle: {...} }
audio.scorePreset || 'chronicle'          // 任何项目默认拿到琵琶锣

// :34-40  用场景中文名猜情绪
/ 夜哭|悲|冷|grief / → energy 1
/ 斩|高潮|斩击|clash|cut / → energy 3

// :87  默认 BPM = 说书人速度
bpm: audio.bpm ?? 84
```

改法：没有 `scorePreset` 就报错或落到中性 `neutral`；能量由 `scene.audio.energy` 显式给；BPM 从 `audio.bpm` 或 score 自带读。

## 5. 任务清单

按依赖顺序，逐项可勾。

- [ ] **T1 总线限幅**：软削波 + 峰值归一到 -1 dBFS。约 10 行，解决 2.020 削波。
- [ ] **T2 峰值/频谱快照测试**：每个配方跑一次，记峰值、时长、频谱重心，进 CI。现在 30 个配方零测试。
- [ ] **T3 拆 L1**：`sound.mjs` + `music.mjs` 的 SYNTHS/乐器/鼓组 → 零依赖纯函数层。
- [ ] **T4 拆 L2**：bus / 限幅 / reverb / duck / `stop`·`build`·`hush` → 独立混音器，输入为纯时间线。
- [ ] **T5 `neutral` 默认 palette**：中性、无风格倾向，任何项目开箱不出错。
- [ ] **T6 chronicle 转 `examples/chronicle/`**：从 `PRESETS` 默认摘掉，保留为完整范例。
- [ ] **T7 黑金 palette**：12 个 type，对齐宣传片分镜。需要新写 score（120BPM，4 段和弦不重样，`stop`/`build`/`hush` 落位）。
- [ ] **T8 `audition` 命令**：按风格渲 15 秒试听，不渲整片。
- [ ] **T9 `audio.md`**（`references/`）：30 配方参数表 + 3 个完整 palette 范例。**这是 agent 不知道音效词汇表的根因**。
- [ ] **T10 手机外放校验接入**：`phoneDb` 检测已存在但未强制。短视频 90% 手机看，必须卡线。

## 6. 三层拆分边界

音效的输入契约已经是纯数据，与画面无关：

```
{ t, type, gain, dur, dir, size, pan, keep }
```

| 层 | 内容 | 依赖 | 复用范围 |
|---|---|---|---|
| **L1 DSP 内核** | 30 配方 + 33 合成器 + 鼓组 | 零依赖，`Float32Array → Float32Array` | 任何 Node 项目 |
| **L2 混音器** | bus / 限幅 / reverb / duck / stop·build·hush | 只依赖 L1 | 任何有时间线的片子 |
| **L3 项目适配** | `audioPlan()`：scene/cues → 时间线 | ticktoon 的 planned/emitted | 留在 skill 内 |

L1+L2 即"独立音效模块"，L3 不动。

## 7. 可行性边界（写进文档，防止后来自我怀疑）

| 类型 | 判定 |
|---|---|
| 低频撞击 / 金属非谐 / 数字短音 / 扫频气流 / 噪点 | ✅ 合成强项 |
| 纸张 / 木头 / 布 / 脚步 | ✅ 可做，有机摩擦靠包络近似 |
| 真实环境声（雨、街、人群） | ❌ 需采样 |
| 人声 / 独奏乐器 | ⚠️ 可做但一眼假 |

**结论**：极简黑金、技术纪录片、UI 音效、数据可视化——这条路是优势。写实纪录、自然场景——此路不通，不必强求。

## 8. 验收标准

专项完成需同时满足：

1. `tt export` 任何项目都不削波（峰值 ≤ 1.0，软限幅后归一到 -1 dBFS）
2. 30 个配方有快照测试，改动会报 diff
3. 至少 3 个可听 palette：`neutral` / `chronicle`（说书）/ `blackgold`（黑金电子）
4. `audition` 能在 5 秒内出 15 秒试听
5. agent 只看 `references/audio.md` 就能写出一个可用的 palette
6. `PRESETS` 无默认历史预设，`sceneEnergy` 无中文硬编码

## 9. 与宣传片的关系

宣传片是**第一个真实用例**，不是专项本身。顺序应为：

```
音效专项 T1（限幅） → T7（黑金 palette） → 试听 → 满意 → T3/T4/T6/T9 收尾
```

不反过来：先拆结构再验证听感，拆了也白拆。
