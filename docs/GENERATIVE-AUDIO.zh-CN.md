# 生成式音频专项

> 状态：**架构已落地（2026-12-11）**。`PRESETS` 已删除，`score` 改为内联显式，`sceneEnergy` 不再猜中文；专项由「待办」转为「已实现，剩下的是打磨」。
> 范围：`platform/audio/` 的**生成式**配乐与音效（DSP 合成）。
> 不包含：TTS 旁白、cue 时间、电平口径——那些在 `docs/AUDIO.md`（编译层音频链），两条链路互不依赖。

## 1. 一句话现状（已实现）

**音效只有两类：录音文件 + 代码合成。** 这是全部设计的核心，代码与文档都按它组织。

第 1–4 节记录重构**之前**的诊断（为什么必须拆掉预设），保留作决策依据；第 5 节是架构判断；第 6 节是已落地清单；实施后的写法见 `skills/ticktoon/references/audio.md` 与 `examples/audio/`。

落地后的三个事实（取代下方的旧诊断）：
1. **没有 `PRESETS`**：`score` / `sounds` 全部内联在 `recipe.audio`，不注册、不选名。`examples/audio/` 只是可抄的数据范例。
2. **音效与配乐解耦**：只有音效、不配 BGM 时独立生成一条 effects 轨；`score` 必须显式给 `parts`，没写直接报错，不再静默塞 chronicle。
3. **缓存指纹哈希整个 `audio` 对象**（`keyOf()`，`index.mjs:119`），改任何谱/音色参数都会重渲——下面 T13 提的旧bug已修。

## 2. 已核查事实（避免重复踩）

- **零采样**。全部 `Float32Array` + 正弦/噪声/滤波器，无音频资产。
- **"琵琶""锣"不是资产**，是参数配置：`pluck` 是 Karplus-Strong 拨弦（`music.mjs:67`，20 行），`gong` 是 5 个非谐分音（`music.mjs:79`，1 行）。
- **谱是人工写的字符串，不是算法生成的**。这是全篇最重要的事实：
  ```js
  // blackgold-score.mjs
  chords: { 1: ['Dm','Dm','Bb','Bb'], 2: ['Dm','Bb','F','C'], 3: ['Dm','Bb','F','Am'] },
  motif:  'D5:1 F5:.5 A5:.5 C6:1 A5:.5 G5:.5 | F5:1 E5:.5 D5:.5 A4:2',
  parts: [{ name: 'pulse', synth: 'kick', pattern: 'x.......x.......', from: 1 }, ...]
  ```
  引擎只做「人写的谱 × 音色合成器 → PCM」。**没有一处旋律是算法决定的。**
- **blackgold 已注册 16 个 type**：`wood / gong / drum / step / thud / stamp / whoosh / impact / pop / tick / click / type / riser / boom / crackle / whir / glint`。（旧记录称「crackle / sub808 / digital swish 一个都没注册」，已不成立。）
- **总线限幅已实现**（`index.mjs:26` `master()`）：RMS 推到 0.09 → `tanh` 软削 ×1.06 → 归一到峰值 0.80（约 -1.9 dBFS）。旧记录「引擎无总线限幅、峰值 2.020」已失效。
- `scores/` 现有 5 个曲式：`ambient / cinematic / lofi / minimal / pop`，作为 `play` 的算法来源（`arp`/`bass`/`motif`/`chord`），不是可选套餐。

## 3. 实测数据（工程 `_verify/audio/`，限幅前测得，除注明外）

| 项 | 结果 |
|---|---|
| 落点精度 | tick 钉 0.5s 网格，偏差 0→16ms，平均 8.5ms（≤ 60fps 一帧 16.7ms） |
| 渲染成本 | 120s 立体声 = 16.1s，7.5× 实时 |
| 削波 | ~~三层叠加 + gain1.6 → 峰值 2.020、918 样本 >1.0~~ **已由 `master()` 修复**，需重测确认 |
| 配乐重复 | `minimal` 跑 120s，59 小节只有 13 个不同小节 —— **根因是 4 和弦 + 1 motif 的循环，不是合成器** |
| 混音层 | `stop`（磁带减速）、`build`（低通 300→6500）、`hush`、`gap`、sidechain、音效压音乐（att 5ms / rel 250ms）、人声三层避让（bed 8dB / busy 全静音 / sfx 6dB，按真实 cue 触发） |

**关于 `voiceRms` 的更正**：它不是 duck 的触发依据（触发用真实 cue 时间），只决定音乐绝对电平的估算基准。

## 4. 三处硬编码技术债（`platform/audio/index.mjs`）

```js
// :157-158  默认预设 = 纸上剧场 + 说书音效
const preset  = PRESETS[audio.scorePreset || 'chronicle'];
const palette = PRESETS[audio.soundPreset  || 'chronicle'];

// :121  默认 BPM = 说书人速度
bpm: audio.bpm ?? 84
```

- `sceneEnergy` 仍按场景中文名猜情绪（`index.mjs:71-72`，行号已从旧的 34-40 挪位）：
  ```js
  if (/夜哭|悲|冷|grief/i.test(text)) return 1;
  if (/斩|高潮|斩击|clash|cut/i.test(text)) return 3;
  // :83 还有一处同样的正则判断 hit
  ```

改法：没有 `scorePreset` 就落到中性 `neutral`（或报错）；能量由 `scene.audio.energy` 显式给（:69 已支持，只是兜底仍是猜）；BPM 从 `audio.bpm` 或 score 自带读。

## 5. 架构判断：通用合成能力 + 每片现写数据，`PRESETS` 不是主线

> **2026-12-11 修正**：本节推翻了初版结论。初版写「M 谱层必须留在 `PRESETS` 里」，那是把「谁决定」和「放在哪」混为一谈，方向错了。

### 5.1 结论

**`PRESETS` 作为架构中心是错的。** 音效要做成通用的：**引擎提供词汇表（合成器 + 配方 + 参数），任何场景用数据现写自己需要的声音**，不经过「先注册一套预设」这道门。

`chronicle` / `blackgold` 应降级为 `examples/`——它们是「怎么写谱」的范例，不是运行时可选套餐。

### 5.2 为什么错，三条

**① 预设在音频里没有对应物，而在画面里也没人这么做。**
这支片子的画面是每片手写 JS：引擎给 `ctx` / `api`，项目写调用。没人会说「先做一套画面风格预设 `chronicle` / `blackgold`，然后让 agent 选一个」。音效凭什么要？**`PRESETS` 就是音效版的「预设剧本」。**

**② 预设把能力锁死在注册表里。**
`audio.scorePreset` 是字符串名，只能从 `PRESETS` 查。要一个新声音，就必须有人先写一整套 palette、提交、注册——**agent 自己写不了**。而 agent 是被要求「用代码写视频」的，音频却只准「选套餐」，两者能力不对等。

**③ 预设把唯一优势换成了「选品」。**
代码写音频真正的优势是**改一个数就能改一个声**（`dur` / `dir` / `size` / `pan` / 段强度 / 和弦 / 动机）。一旦入口是「选名字」，这个优势就全部退回成「换一套声」，和挑素材包没有区别。

### 5.3 现状：底层已经是数据驱动，只有入口卡住

这是好消息——`renderPlan` 接受的就是数据对象：

```js
// upstream/music.mjs:229
export function renderPlan(plan, o = {}) {
  const hasMusic = !!(o.score && o.score.parts && o.score.parts.length);
  const sc = hasMusic ? o.score : { parts: [], key: 'A minor' };
  ...
  const prog  = (list) => ...      // 接受 chords 数组或按段的对象
  const motif = parseMotif(sc.motif);   // 接受 'D5:1 F5:.5 ...' 字符串
```

```js
// index.mjs:164  唯一的入口，被名字卡死
const rendered = renderPlan(plan, { score: preset.score, palette: palette.sound, voice: plan.voice });
```

**已实测**（2026-12-11，`/tmp/inline-test.mjs`）：把 `blackgold` 的 score / sounds 当普通对象直接喂给 `renderPlan`，不碰 `PRESETS`——渲出 11.03s，峰值 0.4214，**0 warning**。所以「约 10 行」不是估计，是确认：改的只是入口取数那两行，引擎一行不用动。

所以不需要重写引擎，只需要**换入口策略**。

### 5.4 目标架构

| 层 | 谁提供 | 形态 |
|---|---|---|
| **词汇表** | 引擎（固定） | 33 合成器 `kick/strings/pluck/bell/sub/...`、30 音效配方 `thud/click/swish/drop/...`、参数 `freq/decay/bright/noise/pan/dur/dir/size` |
| **作品** | 每片现写 | `audio.score`（`key/bpm/chords/motif/parts/lift/swing`）+ `audio.sounds`（自定义 type → 合成层） |
| **范例** | `examples/` | 两套完整写法，供抄结构，不进运行时选择 |

内联契约（`recipe.audio` 里直接写，不需要注册）：

```json
"audio": {
  "generator": "score",
  "bpm": 132,
  "score": {
    "key": "D minor",
    "chords": { "1": ["Dm","Bb"], "2": ["Dm","F","C"], "3": ["Dm","Bb","F","Am"] },
    "motif": "D5:1 F5:.5 A5:.5 C6:1 | F5:1 E5:.5 D5:.5 A4:2",
    "parts": [
      { "name": "pulse", "synth": "kick", "pattern": "x.......x.......", "gain": 0.4, "from": 1 },
      { "name": "arp", "synth": "pluck", "play": "arp", "octave": 5, "gain": 0.09, "from": 1 }
    ]
  },
  "sounds": {
    "glassHit": { "use": "glint", "note": "A5", "dur": 0.6, "count": 3 },
    "deepThud": { "layers": [{ "use": "thud", "freq": 54, "decay": 8 }, { "use": "click", "freq": 2600, "gain": 0.3 }] }
  }
}
```

`renderPlan` 已经认得这些字段，**只是现在拿不到**——它们被 `PRESETS[name]` 挡住了。

### 5.5 改造要点（很小，但有三处坑）

```js
// 1) 入口：内联优先，preset 只作降级兜底
const score  = audio.score  ?? PRESETS[audio.scorePreset]?.score;
const sounds = audio.sounds ?? PRESETS[audio.soundPreset]?.sound.sounds;
if (!score || !score.parts?.length) throw new Error('audio.score 未提供：音频要写，不要靠默认预设');
```

**坑 1｜不静默兜底**：没写 `score` 就报错，不要塞一段 `neutral` 空谱。静音比报错更难发现——这正是「配了音效却没声音」的同类事故。
**坑 2｜缓存指纹**：`keyOf()`（`index.mjs:135`）现在只哈希 `audio.scorePreset` 名字。改成内联后必须哈希 **score / sounds 内容**，否则改谱不会重渲，拿到旧 wav。
**坑 3｜`sound` 结构与 `sounds` 的区别**：palette 是 `{ name, space, ambience, vary, sounds: {...}, hit, rise, logo }`。内联时 `audio.sounds` 只替换 `sounds` 表，其余（空间/变化/落点）要么同层内联，要么走缺省。别只内联 `sounds` 就以为整套都在。

### 5.6 什么该由人决定（保留但换位置）

初版这条判断仍然成立，只是落点从 preset 改为内联数据：

- **音色波形**：DSP 全代码。零资产、可参数化、无版权。
- **谱（音符/节奏/和弦/段落）**：必须人写，不该算法生成。能被记住的旋律来自刻意设计；算法会给你 200 句都「还行」的，恰好最容易被识破。
- **写实环境声**：不做。合成一眼假，本片也不需要。

**判据不变**：不是「有没有人参与」，而是「改一个数能不能改一个声」。只是这份数据现在属于**每个项目**，不再属于一张全局注册表。

## 6. 任务清单

**2026-12-11 状态更新**：A 组全部落地，T9 已补。剩余 B 组是打磨项。

### A. 拆入口（✅ 已全部落地）

- [x] ~~**T12 内联入口**~~：`audio.score` / `audio.sounds` 内联生效，`PRESETS` 从 `index.mjs` **彻底删除**（不是降级兜底，是直接删掉）+ 四个 preset 文件删除。
- [x] ~~**T13 缓存指纹修正**~~：`keyOf()`（`index.mjs:119`）现在哈希整个 `audio` 对象（`JSON.stringify({version, mode, audio, plan})`），改任何谱/音色都重渲。
- [x] ~~**T14 不静默兜底**~~：`score` 模式没写 `audio.score.parts` 直接抛错（:154）；`bgm` 模式没写 `style` 抛错（:184）。只有音效时 `generator` 可省略，独立生成 effects 轨（:171）。
- [x] ~~**T15 两套 palette 迁 `examples/`**~~：`chronicle` / `blackgold` 迁到 `examples/audio/`，`recipe.mjs` 校验拒绝 `scorePreset` / `soundPreset` 旧字段（`RECIPE_AUDIO_KEY_UNKNOWN`）。
- [x] **额外落地**：`sceneEnergy` 去掉中文正则，改为 `scene.audio.energy` 显式（缺省 2）；录音 manifest 从 74 条精简到 **14 条且全部真实存在**，历史全表留 `manifest.full.json`。

### B. 让通用能力可用

- [ ] **T2 配方快照测试**：30 个配方各跑一次，记峰值、时长、频谱重心，进 CI。现在只有 2 个「保持原版 PCM」测试——改一行可能悄悄变声。
- [ ] **T8 `audition` 命令**：给一段内联 score 渲 15 秒试听，不渲整片。听感判断必须 5 秒内能做完。新增的 `audio-config.test.mjs` 只验配置合法性，不验听感。
- [x] ~~**T9 `references/audio.md`**~~：已补——两类音效（录音 `name` / 合成 `type`）、配方表、内联 score 写法、examples 引用，agent 现在能自己写出可用声音。
- [ ] **T10 手机外放校验**：`phoneDb` 已算且进报告（宣传片实测 -3.25 dB，正常），但仍只 warn 不拦截。

### C. 已完成的旧项

- [x] ~~T1 总线限幅~~：已实现（`master()`：RMS → tanh → 归一 0.80）。**待办仅剩：重测峰值 ≤ 1.0。**
- [x] ~~T7 blackgold palette~~：已实现（16 type + 人写谱）——**但它现在的正当身份是范例（T15），不是运行时选项。**

### D. 撤销/降级的旧项

- ~~**T5 `neutral` 默认 palette**~~ → **撤销**。做「另一套预设当默认」= 换名字继续搞预设。正确做法是 T14：没写就报错，让每个项目自己写。
- ~~**T11 谱数据扩充（补齐 minimal/cinematic）**~~ → **降级**。内联后谱属于每个项目；引擎曲式只作 `play` 的算法（`arp`/`bass`/`motif`/`chord`），不需要把它们都包装成可选套餐。
- **T3/T4 拆 L1/L2（暂缓）**：拆结构不改善听感，等第二个项目要复用时再拆。

## 7. 代码结构拆分边界（L1/L2/L3，与 §5 的架构判断是两回事）

`§5` 讲「能力从哪进项目」，本节讲「代码怎么分」。音效的输入契约已经是纯数据，与画面无关：

```
{ t, type, gain, dur, dir, size, pan, keep }
```

| 层 | 内容 | 依赖 | 复用范围 |
|---|---|---|---|
| **L1 DSP 内核** | 30 配方 + 33 合成器 + 鼓组 | 零依赖，`Float32Array → Float32Array` | 任何 Node 项目 |
| **L2 混音器** | bus / 限幅 / reverb / duck / stop·build·hush | 只依赖 L1 | 任何有时间线的片子 |
| **L3 项目适配** | `audioPlan()`：scene/cues → 时间线 | ticktoon 的 planned/emitted | 留在 skill 内 |

## 8. 可行性边界（写进文档，防止后来自我怀疑）

| 类型 | 判定 |
|---|---|
| 低频撞击 / 金属非谐 / 数字短音 / 扫频气流 / 噪点 | ✅ 合成强项 |
| 纸张 / 木头 / 布 / 脚步 | ✅ 可做，有机摩擦靠包络近似 |
| 真实环境声（雨、街、人群） | ❌ 需采样 |
| 人声 / 独奏乐器 | ⚠️ 可做但一眼假 |
| **有记忆点的旋律** | ⚠️ 能合成音色，能算准节奏，**但旋律本身要人写**（§5.6） |

**结论**：极简黑金、技术纪录片、UI 音效、数据可视化——这条路是优势。写实纪录、自然场景——此路不通，不必强求。

## 9. 验收标准

**架构项（核心）已达标 1/2/3/7/8：**

1. ✅ 任何项目都能不注册预设而写出自己的配乐与音效（`audio.score` / `audio.sounds` 内联生效）——`audio-config.test.mjs` 与宣传片实测均通过
2. ✅ 没写 `audio.score.parts` 时报错，不静默塞默认配乐
3. ✅ 改 score/sounds 内容 → 指纹变 → 重渲（强制删缓存后实测 `cached:false`、25s 重渲）
4. ⬜ `tt export` 任何项目都不削波（峰值 ≤ 1.0）——总线限幅已实现，未跑全项目峰值扫描
5. ⬜ 30 个配方有快照测试，改动报 diff——**剩余最大缺口**
6. ⬜ `audition` 能在 5 秒内出 15 秒试听——未实现
7. ✅ agent 只看 `references/audio.md` 就能写出一个可用的 score + sounds（不需要挑预设）
8. ✅ `PRESETS` 删除；`examples/` 下两份完整写法；无中文场景名硬编码

## 10. 与宣传片的关系

宣传片是**第一个真实用例**，也是内联通道的验证对象：它不选预设，`src/audio.json` 直接写自己的 score（10 层）+ sounds（17 个 type）。

剩余打磨顺序：

```
T8 audition（能快速听） → T2 快照（防倒退） → 按 report 的 14 条诊断改宣传片的谱（治重复）
```

不反过来：先拆 L1/L2 结构再验证听感，拆了也白拆。

**实测验证（2026-12-11）**：构建通过、132s / 41 条字幕；强制删缓存后音频真实重渲（`cached:false`、25s），引擎报告 `phoneDb -3.25 dB`（正常）、`sfxDropped 0`。报告也给出 14 条谱诊断——65 小节只有 3 种、pulse 占 52% 响度、5 层听不到——正好是 T2/T8 要解决的可听性问题，不是架构问题。

**这支片子的音频结论**：50 个音效事件全部是「音色 + 排点」，没有一处需要写实环境声，**全代码可行**。而且必须全代码——act3a 的旁白就是「声音也是代码」，一旦引入采样，这句话自我否定。

它同时是「内联通道」的验收样本：如果 agent 能只靠 `references/audio.md` 给这支片子写出一份可听的 score + 十几个音效配方，那这套架构就成立；如果必须回去改 `PRESETS`，那说明还有一层没拆开。

唯一诚实的短板：**全片没有一段能被哼出来的旋律**。`blackgold` 的 motif 只有一句、只在最强段出现。若要「看完能记住调子」，谱层需要专门加写——那是人的活儿，不是算法能补的。
