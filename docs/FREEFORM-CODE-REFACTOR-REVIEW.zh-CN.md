# Freeform Code 重构：评审意见与事实依据

> 状态：评审稿，**未实施**
> 评审对象：`docs/FREEFORM-CODE-REFACTOR.zh-CN.md`
> 用途：供讨论与决策，不构成实施计划
> 日期：2026-12-10

本文只做三件事：把已经验证过的事实摆出来、指出设计文档与代码实际不一致的地方、给出可讨论的修改意见。**所有"事实"都标注了证据位置和验证方式；推断一律标明"未验证"。**

---

## 0. 一句话结论

重构方向成立，且技术上比设计文档预估的更省力（引擎与 schema 已有 setup / needs / Three 支持）；真正的风险不在引擎，而在三处仍按旧架构写死的守门人（ref-shots 强依赖）、一处被共享修改的校验函数（`validateRules`）、以及一个尚未建立的 params 回归基线。

---

## 1. 事实核查

### 1.1 引擎侧（已验证）

| 结论 | 证据 | 验证方式 |
|---|---|---|
| 引擎原生支持 setup / draw 两段式，无需改协议 | `src/clip/code-clip.ts:261-271`（`enter()` 只调一次 `run`，若返回函数则赋给 `this.draw`）；`:71-72` 类型注释 "Setup returns a draw function to become two-phase" | 读源码 |
| `api.three()` 只能在 setup 阶段调用 | `src/clip/code-clip.ts:336-341`，非 setup 调用直接抛错，错误文案点名 "may only run in setup" | 读源码 |
| `needs: ['three']` 的判断是 **composition 级**，不是 scene 级 | `src/compositor/canvas-compositor.ts:73-76`：`this.composition.scenes.some((scene) => scene.needs.includes('three'))` | 读源码 |
| 预览与导出**都已**按需加载 Three | 导出：`dist/export-page.js` 中 `needsThree ? await loadThree() : void 0`；预览：`dist/preview-panel.js` 中 `needsThree ? await loadThree() : globalThis.THREE` | 读打包产物 |
| 每帧从头重绘，无跨帧状态 | `src/clip/code-clip.ts:219-243`（每次 tick 前 `resetCanvas`） | 读源码 |

**推论（重要）**：设计文档 8 节风险表中的"Three 在预览与导出中不一致"，**当前不成立**——两侧都已实现，且共用同一 `loadThree`。该风险应降级或删除。

但 1.3 节那条"未声明时不加载 Three，保持普通 Canvas 场景轻量"要改写：因为判断是 composition 级，**一部片子里只要有一个场景需要 Three，全片宿主都会加载**。纯 Canvas 片子才轻量，混合片子不会。

### 1.2 Skill 编译层（已验证，注意：这些改动在工作区尚未提交）

| 结论 | 证据 |
|---|---|
| `scene.setup` 与 `scene.needs` 已在 schema 白名单中 | `platform/compile/schema.mjs:29` |
| code 分支已解析 setup / needs，并对两者都做静态扫描 | `schema.mjs:618-637` |
| params 分支明确拒绝 setup / needs，报 `SCENE_SETUP_NEEDS_IN_PARAMS_MODE` | `schema.mjs:647-650` |
| emit 已把 setup 拼到外层作用域（draw 之外） | `platform/compile/emit.mjs:185-190` |
| emit 已透传 `scene.needs` | `emit.mjs:123`：`new Set(scene.needs || [])` |
| setup 与 code 共用 `normalizeSceneCode`，因此同受 5 万字符上限 | `schema.mjs:214-218` + `:621-622` |

**工作区实测状态**（`git status`）：`refactor/freeform-code` 分支，7 项未提交改动——`emit.mjs`、`recipe.mjs`、`schema.mjs`、`build.mjs` 已修改，`recipes/freeform/`、`recipes/repo-explainer/`、本文档所在目录为新增。

也就是说：**设计文档写的"阶段 A / 阶段 B"，代码里已经做了大半。** 这是好事，但意味着文档需要先与代码对齐，否则后续讨论会基于过时的假设。

### 1.3 检查体系现状（已验证）

| 结论 | 证据 |
|---|---|
| `check.mjs` **只跑 params** | `platform/compile/check.mjs:9`：`if (recipe?.mode !== 'params') return bag;` |
| `code-scan.mjs` **只跑 code**，拦截清单：`require` / `fetch` / `XMLHttpRequest` / `WebSocket` / `document.` / `window.` / `localStorage` / `eval` / `new Function` / `Date.now` / `new Date` / `Math.random` / `while` / `for(;;)` | `platform/compile/code-scan.mjs:14-30` |
| `qa.mjs` 只抓"执行了但没有墨迹"，且跳过 text / caption / inkless | `platform/inspect/qa.mjs:11-26` |
| `tt qa` 遇到 params **直接跳过，不起浏览器、不抓帧** | `platform/cli.mjs:317-341` |
| 联系表是 12 格 PNG | `platform/inspect/quality.mjs:38,83,94`（`gridCount = 12`，`qa-sheet.png`） |

**推论**：所谓"检查要分成两条分支"——**底层已经是两条分支**，不存在"新做一套"的工作量。真正的问题在上层守门人（见 1.4）。

### 1.4 仍按旧架构写死的三处（已验证，且有实测）

| 位置 | 硬约束 | 后果 |
|---|---|---|
| `platform/project/ref-shots.mjs:156-161` | code recipe 缺 `ref-shots/` → `REF_SHOTS_MISSING` | 直接失败 |
| `ref-shots.mjs:166-171` | `ref-shots/` 为空 → `REF_SHOTS_EMPTY` | 直接失败 |
| `ref-shots.mjs:286-289` | code recipe 缺 `recipe.md` → `RECIPE_DOC_MISSING` | 直接失败 |
| `ref-shots.mjs:274-283` | code 的回归输入只能由 ref-shots 合成；params 走 `skeleton.storyboard.json` | 无 ref-shots 即无回归输入 |
| `platform/project/baseline.mjs:21-30` | 遍历全部 recipe，输入统一走 `recipeRegressionInput` | freeform 在基线里必为 failed |

**实测证据**（运行 `node platform/cli.mjs recipe audit freeform`）：

```
✓ bar-race            params  12s / 1 场 / 单元 1
✓ blackboard-lesson   code    27.97s / 1 场 / 镜头参考 1
✓ crayon-guide        code    32.5s / 4 场 / 镜头参考 4
✓ flash-cut           code    20.43s / 12 场 / 镜头参考 12
✓ flat-motion         code    45.4s / 6 场 / 镜头参考 6
✓ footage             params  8.24s / 2 场 / 单元 2
✗ freeform            code    0s / 0 场 / 镜头参考 0
   ✗ [REF_SHOTS_MISSING] ref-shots/ — code recipe 必须有 ref-shots/ 目录
✓ medical-3d          code    24s / 3 场 / 镜头参考 3
✓ news-broadcast      params  10.5s / 1 场 / 单元 1
✓ paper-chronicle     code    75.7s / 9 场 / 镜头参考 9
✓ repo-explainer      code    40s / 7 场 / 镜头参考 7
✓ whiteboard-explainer code   42.11s / 5 场 / 镜头参考 5
```

11 个旧 recipe 全绿，唯一的红是**刚建的新 recipe**。所以"检查要跟着清理"不是预备动作，是当前就已经亮红灯。

### 1.5 params 保护（已验证，有一处泄漏）

| 结论 | 证据 |
|---|---|
| params 场景拒绝 `code` / `resources` | `schema.mjs:639-646` |
| params 场景拒绝 `setup` / `needs` | `schema.mjs:647-650` |
| params 必须有 `template`；code 不许有 | `platform/compile/recipe.mjs:76-84` |
| emit 走两条独立分支（模板 `draw(g, P0)` vs `scene.code`） | `emit.mjs:218` / `:212` |
| **`validateRules` 是 params / code 共用** | `recipe.mjs:71` 无条件调用 |

**泄漏点**：工作区改动把 `validateRules` 从"rules 必填、`safeMargin` 必填、`forbid` 非空"改成了三者全部可选（`recipe.mjs:103-108`、`:118-122`、`:148-151`）。

- 对 freeform：必须。
- 对 params：当前三个 params recipe 都写了 `rules`，所以**产出不变**；但"params 必须声明视觉规范"这道保护被一起拆了，将来误删不会被编译器发现。

另有一处需要澄清的事实：`safeMargin` 缺失不会让 kit 崩——`platform/kit/geom.js:41-46` 有兜底，`RULES.safeMargin` 不存在时退回 `DEFAULT_MARGIN`（0.06）。但 `platform/compile/captions.mjs:553` 直接把 `recipe.rules.safeMargin` 传给字幕边距计算，缺失时字幕 margin 为 `undefined`。**两条路径对缺失值的处理不一致**，这点在设计文档 2.3 把 `safeMargin` 归为"交给 Agent"时没有考虑。

### 1.6 分发与归档（已验证）

| 结论 | 证据 |
|---|---|
| 发布包 = `skills/ticktoon/` 目录整体打包 | `.github/workflows/release.yml:28-31`：`cd skills/ticktoon && zip -qr ...` |
| `skills/ticktoon/` 是安装单元 | `README.zh-CN.md:277-278`："可安装的 skill 本体" |
| `recipes/` 下任意 `recipe.json` 都会被注册成 recipe | `schema.mjs:69-90`（递归 `walk`） |
| `listed: false` 只影响推荐列表，**仍可按 id 调用** | `schema.mjs:60-62` 仅校验类型；注册在 `:90` 无条件执行 |

**推论**：把 ref-shots 备份放在 `skills/ticktoon/` 里的任何位置，都会①随发布包下发；②被 agent 扫描到。放在 `recipes/` 下更糟——会被当成可用 recipe 注册。

---

## 2. 设计文档需要修订的地方

| 文档位置 | 现表述 | 建议改为 | 依据 |
|---|---|---|---|
| 1.1 病因 | "审美约束逐渐成为表达上限" | 改为"约束的来源不可靠"：ref-shots 与 rules 由低成本模型产出，其审美天花板被固化进配方 | 项目负责人说明：现有参考镜头与风格均由最便宜的模型生成 |
| 2.4 / 5.1 | "未声明时不加载 Three，保持普通 Canvas 场景轻量" | "全片无 Three 场景时不加载；混合片子全片加载" | `canvas-compositor.ts:73` |
| 4.3 | 只列技术检查，未说 QA 产物 | 明确区分"门禁"与"产物"（见 M5） | `qa.mjs` 与 `quality.mjs` 职责不同 |
| 5.2 | "需要增加独立的 `scene.setup`" | "已实现，需验证" | `schema.mjs:621`、`emit.mjs:185-190` |
| 8 风险表 | "Three 在预览与导出中不一致" | 删除或降级 | 两侧均已 `loadThree` |
| 8 风险表 | "字幕 / 音频配置失去默认值" | 补充 `safeMargin` 在 geom 与 captions 两处处理不一致的事实 | `geom.js:41-46` vs `captions.mjs:553` |
| 阶段 A | "用 repo-explainer 验证" | 明确 repo-explainer 自带 249KB 素材（含 193KB 截图）与 8 个 ref-shots，验证的是"旧代码能否搬进新壳"，不是 freeform 的价值 | 目录实测 |

---

## 3. 修改意见

每条独立可讨论，标注代价。

### M1 · ref-shots 从"契约"降为"可选素材"

**改**：`readRecipeRefShots` 缺目录 / 空目录时返回空列表而非 error；`recipeRegressionInput` 的 code 分支改为"有 ref-shots 用 ref-shots，否则用 `skeleton.storyboard.json`，再否则用 `examples/`"。

**为什么**：这是唯一一处让新 recipe 直接失败的地方（1.4 实测）。且设计文档的目标就是"新风格不再新增 recipe"，若仍要求每个 code recipe 必备 ref-shots，等于把旧模式制度化。

**注意**：`audit.mjs:37-39` 只在"有 ref-shots"时追加一条通过记录，本身不报错——**改 audit 无效，必须改 `ref-shots.mjs` 的返回**，否则会留下静默假通过。

**代价**：无。旧 recipe 行为不变（它们都有 ref-shots）。

### M2 · `validateRules` 按 mode 分支

**改**：`rules` 可省略仅对 `mode === 'code'` 生效；params 仍要求 `rules` 与 `safeMargin`。

**为什么**：`recipe.mjs:71` 是共用调用（1.5）。当前改法对 params 同样放开了保护，属于"顺手把别人的门也拆了"。

**代价**：约 5 行。params 现有产出零变化。

### M3 · `safeMargin` 定位修正

**改**：`safeMargin` 不进 freeform 的必填项，但也不能简单删除——
- 字幕侧：`captions.mjs:553` 在缺失时给 `undefined`，需改成与 geom 一致的回退；
- 绘制侧：`geom.js:41-46` 已有 0.06 兜底，保持不变。

**为什么**：`safeMargin` 影响"字幕是否被裁"，属于信息完整性而非审美。它应当是可覆盖的**平台默认值**，不是 Agent 的自由变量。

**代价**：小。但要决定这个默认值放哪（recipe 侧还是 platform 侧）。

### M4 · 检查体系显式二分（不改底层，只改表达与文档）

**改**：
- `check.mjs` 改名或加注释，明确它是 **params 分支专用**（实际已如此）；
- `code-scan.mjs` 明确是 **code 分支专用**；
- 文档中新开一节，写清两支各自查什么（见下）。

| 分支 | 查什么 | 不查什么 |
|---|---|---|
| params | `template.params` 契约（required / type / enum）、字体与资源声明对账、`params.src` 非空、编译通过 | 不抓帧、不跑 QA |
| code | 确定性扫描（墙钟 / 随机 / 外部 IO / 未声明资源）、编译通过、空墨迹门禁 | 安全边距、字号、构图、碰撞、节奏 |

**为什么**：能力已具备，缺的是命名与文档，否则后续维护者会以为 code 场也受 `check.mjs` 保护。

**代价**：低（主要是注释与文档）。

### M5 · QA 拆成"门禁"与"产物"

**改**：
- **门禁**：`QA_INK_EMPTY` 保留在 `tt qa` 退出码里（真 bug：字体没加载、颜色透明、资源丢失）；
- **产物**：`qa-sheet.png` 从门禁流程中解耦，变成独立开关（`tt sheet` 或 `--sheet`），按需生成。

**为什么**：两者目的不同——门禁判"能不能过"，联系表供"人看画面"。目前 `quality.mjs` 把它们绑在一次浏览器采样里，导致想看图必须跑整套门禁。

**手机端需求**：preview 需要起 Chrome，手机无法预览；`qa-sheet.png` 是手机上唯一能看画面的途径。因此产物不是可选项，而是**移动端验收的唯一通道**，只是不该挡编译。

**代价**：中等（拆 `quality.mjs` 的输出路径）。

### M6 · params 也出联系表（4 格）

**改**：`tt qa` 对 params 当前完全跳过（`cli.mjs:329-341`）；建议改为"跳过门禁，但仍生成 4 格联系表"。

**为什么**：params 模板固定，不会出现空墨迹，跳过门禁合理。但"跳过门禁"与"没有图"是两件事——现在 params 成片在手机上无法确认效果。4 格足够看清版式，成本远低于 12 格。

**代价**：低（复用现有采样，只改参数与分支）。

### M7 · ref-shots 备份的落点与规则

**改**：备份放仓库根 `archive/ref-shots/`，**不放 `skills/ticktoon/` 下**；附 `README.md` 写明"仅代码备份，不构成创作参考"。

**约束（三条必须同时满足）**：

| 位置 | 进发布 zip | 被 catalog 注册 | 保留 git 历史 |
|---|---|---|---|
| `skills/ticktoon/recipes/` 下 | 是 | **是** | 是 |
| `skills/ticktoon/archive/` | **是** | 否 | 是 |
| 仓库根 `archive/` | 否 | 否 | **是** |
| 仓库外目录 | 否 | 否 | 否 |

**为什么**："不要参考"写在文档里没有约束力——只要文件在 skill 树里，agent 的 `ls` / `grep` / `Glob` 都能读到。位置才是约束。

**相关处理**：`repo-explainer/ref-shots/assets/live-demo.jpg`（193KB）是真实产品截图，属资产而非审美选择，建议迁到 `assets/`，不要跟代码备份混放。

**待决策**：repo-explainer 本身归档还是保留为对照样例（它自带 8 个 ref-shots + 249KB 素材，是旧体系最重的产物）。

### M8 · params 冻结程序

**改**：在任何进一步改动前先建立基线：

```bash
cd skills/ticktoon
node platform/cli.mjs ci --baseline --write    # 首次生成 output/baseline.json
```

此后每完成一个阶段跑 `node platform/cli.mjs ci --baseline`（不带 `--write`），**params 三行的 hash 必须保持不变**。

**现状**：`skills/ticktoon/output/baseline.json` **不存在**（已验证），即当前没有任何东西能证明 params 未被改动。

**陷阱**：`--write` 是全量刷新。若某次 params 的 hash 变了又顺手 `--write`，回归就被洗掉且不可追查。建议把 params 三个 hash 另抄一份到 `docs/` 作不可刷新对照。

**代价**：一次性几秒到几十秒。

---

## 4. 已记录但本次不做的事

| 事项 | 原因 |
|---|---|
| A/B 对照实验（旧 recipe vs 裸 freeform 同题材对比） | 项目负责人判断：现有 ref-shots 与风格均由低成本模型产出，问题在"标准来源不可靠"而非"约束过紧"，无需再验证。**但注意**：这排除了"约束过紧"假设，未验证"强模型在 freeform 下产出更好"这一正向假设，属于有意识的取舍 |
| 按 scene 粒度按需加载 Three | 需改 compositor 资源池逻辑，成本明显高于收益 |
| 长片资源内存淘汰策略 | 设计文档 8 节已声明不在本次范围 |
| 为 freeform 补充 gallery 示例 | 依赖 M7 的归档决策，且弱模型产出的示例对强模型可能是负向锚定 |

---

## 5. 待决策清单

1. **repo-explainer 去留**：归档（阶段 A 需另写验证样例）还是保留为旧体系对照组？
2. **`safeMargin` 默认值归属**：写进 platform、写进 freeform recipe，还是仅在字幕侧兜底？
3. **`forbid` 在 freeform 中填什么**：清空？还是改填技术禁令（禁止墙钟 / 网络 / 无种子随机 / Promise）？
4. **联系表默认格数**：code 12 格、params 4 格，还是统一 8 格？
5. **旧 code recipe 退出的验收标准**：设计文档写"用户通过预览确认"，缺少可比对的基线。是否接受"新旧各出一版同题材、人工对比"作为验收？
6. **阶段 A 的验证样例**：用 repo-explainer（旧重度样例）还是新写一个跨界题材（如"白板节奏讲排行榜数据"，旧体系无解）？

---

## 6. 附：验证记录

```
# freeform 在现有 audit 下的状态
$ node platform/cli.mjs recipe audit freeform
✗ freeform  code  0s / 0 场 / 镜头参考 0
   ✗ [REF_SHOTS_MISSING] ref-shots/ — code recipe 必须有 ref-shots/ 目录

# 基线现状
$ ls skills/ticktoon/output/baseline.json
不存在

# 工作区
$ git branch --show-current
refactor/freeform-code
$ git status --porcelain
 M skills/ticktoon/platform/compile/emit.mjs
 M skills/ticktoon/platform/compile/recipe.mjs
 M skills/ticktoon/platform/compile/schema.mjs
 M skills/ticktoon/platform/project/build.mjs
?? docs/FREEFORM-CODE-REFACTOR.zh-CN.md
?? skills/ticktoon/recipes/freeform/
?? skills/ticktoon/recipes/repo-explainer/
```

**未验证项（明确标注）**：

- `setup` 中绘制的图元不进 receipt（`ctx.fillText` 记账与 `TT.pen` 包围盒重置都包在 draw 内），因此"全在 setup 里画、draw 里什么都不画"的场景可能被 QA 误判为空墨迹。属推断，未实测。
- 混合片子加载 Three 后的实际内存增量，未测量。
- `uses.audio` 覆盖对 params 的影响（新增能力，默认不写不生效），仅有代码路径确认，未做回归验证。
