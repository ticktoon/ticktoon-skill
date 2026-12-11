# Freeform Code 架构重构设计

> 状态：阶段 A / B / C 已完成，待整体验收后合并 `main`  
> 分支：`refactor/freeform-code`  
> 目标合并分支：`main`（仓库实际默认分支；日常称 master）  
> 原则：**平台提供公共能力，Agent 负责创作决策。**  
> 命名更新：文中的 `freeform` recipe 现已改名为 `general`；本文保留重构当时的历史命名，当前协议以 `skills/ticktoon/references/storyboard.md` 为准。

## 1. 背景

当前 `ticktoon-skill` 把多类内容都实现为独立 code recipe，例如白板、黑板、扁平 MG、快闪、纸上剧场等。每个 recipe 同时承载两类内容：

1. **技术生产契约**：编译、资源、字幕、音频、pacing、QA；
2. **审美与叙事约束**：安全边距、字号阶梯、线条规范、禁用版式、叙事结构、指定 ref-shots。

在 Agent 代码生成能力快速提高的背景下，第二层内容逐渐成为表达上限：

- 用户需要先判断自己的题材像哪一种既有 recipe；
- 混合多种视觉语言时会受到 recipe 边界限制；
- 新风格必须新增 recipe，维护成本高；
- 所有项目容易呈现相似的构图和节奏；
- ref-shots 容易被当成允许效果清单，而不是可选示例。

与此同时，引擎本身已经具备 Canvas 2D、Three、setup/draw、离屏渲染和确定性帧生成等能力，但 skill 的普通 code 场景尚未完整开放这些能力。

因此需要重新划分运行时配方与创作自由的边界。

## 2. 目标

### 2.1 运行时只保留两类 recipe

- **一个通用 `freeform` code recipe**：负责自由 Canvas / Three 场景的技术生产；
- **若干 params recipe**：继续服务固定模板，例如新闻卡、排行榜。

`freeform` 不代表低质量默认值，而是 **不规定审美方向**。

### 2.2 公共能力保持复用

以下能力继续由平台和 kit 提供，Agent 按需选择：

- TTS、字幕样式与时间轴；
- BGM / SFX；
- 字体和素材 manifest；
- `TT.text`、`TT.pen`、`TT.mark`、`TT.chart`、`TT.geom` 等绘制工具；
- 固定转场预设；
- 预览、圈注、stills、QA、det 和导出；
- Three、setup/draw、离屏 Canvas 等图形能力。

kit 是工具箱，不是必须遵守的画风。

### 2.3 创作决策交给 Agent

以下内容不再作为所有 code 场景的通用约束：

- `safeMargin`、`scale.title / label / note`、`stroke`；
- 叙事结构、题材枚举和固定节奏；
- 配色、卡片、圆角、粒子、排版等审美禁令；
- 必读 recipe.md；
- 必读或限定范围的 ref-shots；
- 默认 BGM 情绪和特定字幕风格。

已有经验可以保留为**可选示例或独立文档**，但不参与运行时限制。

### 2.4 释放引擎已有能力

- code 场景可声明并使用 Three；
- 支持一次性 setup 与每帧 draw；
- 允许创建和持有几何体、材质、粒子系统、离屏缓冲等场景状态；
- 预览、QA、stills 与导出使用一致的能力注入。

## 3. 非目标

本次重构不做以下事情：

- 不开放任意网络请求、DOM、系统时钟或无种子随机；
- 不引入第二套视频运行时或拖拽式可视化编辑器；
- 不要求 Agent 使用固定镜头、固定 prompt 或固定叙事结构；
- 不为每种新风格新增运行时 recipe；
- 不在验证完成前合并 `main`；
- 不把旧 recipe 的审美规则换个名字后继续作为强制校验。

确定性、资源声明、离线渲染和导出一致性仍然是硬约束。

## 4. 目标架构

```text
storyboard.json
  ├─ recipe: freeform
  ├─ 可选的字幕 / 音频项目选择
  └─ scenes[]
       ├─ setup?              # 一次性初始化
       ├─ code                # 每帧绘制
       ├─ needs?              # 例如 ["three"]
       ├─ resources[]         # 图片 / 字体 / 视频 / data
       └─ transition?

platform/
  ├─ compile/                 # 校验、资源解析、emit、确定性
  ├─ kit/                     # 可选公共绘制与字幕能力
  ├─ preview/                 # 预览与圈注
  ├─ inspect/                 # stills / QA / det
  └─ project/                 # new / build / audit / ref-shots

examples/                     # 可选参考，不是创作契约
  ├─ repo-explainer/
  └─ gallery/
```

### 4.1 `freeform` 的最小职责

`freeform` 只保留：

- `mode: "code"`；
- 必要的选择元数据；
- 中性字幕与音频默认值；
- 技术资源声明；
- 编译和预览所需的最小 pacing / 时长处理；
- 全局技术检查。

`rules` 中的审美字段改为可选；缺失时不施加特定风格规则。`forbid` 不再承载通用审美限制。

### 4.2 字幕与音频

`freeform` 不强制绑定某种字幕风格或 BGM 情绪：

- 无旁白项目默认不生成字幕、不主动添加 BGM；
- 需要旁白时，TTS 仍由现有链路生成；
- Agent 可按项目选择字幕 kit、字体、位置和样式；
- Agent 可按项目选择 BGM / SFX；
- 具体字段优先复用现有 `uses` / override 机制；若现有机制不足，再增加最小的 storyboard 级 `captions` / `audio` 覆盖，并更新 schema 与文档。

### 4.3 QA

通用 code 模式只做技术检查：

- 渲染页错误；
- 场景执行但没有可见墨迹；
- 资源缺失；
- 非法 API 和非确定性写法；
- 编译与导出错误。

安全边距、标题字号、线条粗细、构图、碰撞、叙事和节奏不做统一评分。用户通过 Preview Studio 人工判断。

### 4.4 参考镜头

现有 ref-shots 从“recipe 契约”转为“可选示例”：

- 不是必读；
- 不是效果白名单；
- 不要求按其顺序组织整部影片；
- 可以按技术主题检索，例如代码变帧、画廊、地图、粒子、手写；
- 审计和基线测试需要改为面向通用 examples，而不是旧 code recipe 目录。

## 5. Three 与 setup 设计

### 5.1 Three

- `needs` 不进入 Agent 的 storyboard 输入协议；`emit` 根据 `api.three(` / `THREE` 自动推断，并将内部能力写入 composition scene 的 `needs`；
- skill 增加与引擎匹配的 `three` 依赖；
- Node 渲染宿主和浏览器预览宿主统一注入 Three module；
- 全片没有任何场景使用 Three 时不加载；由于引擎按 composition 判断，只要一个场景使用 Three，混合片子的宿主会为全片加载。

### 5.2 setup / draw

引擎本身支持 CodeClip 的 setup 与返回 draw。当前 emit 将 `scene.code` 放在每帧 draw 内，因此需要增加独立的 `scene.setup`：

1. setup 在场景进入时执行一次；
2. setup 中可使用 `api.three()`、创建离屏 canvas 和持久对象；
3. setup 返回的状态由 draw 闭包捕获；
4. draw 仍根据 `api.t` 计算画面，不依赖墙钟；
5. setup 同样纳入资源引用扫描、禁用 API 扫描和代码长度检查。

第一版不要求 Agent 必须写 setup；普通场景仍只写 `code`。

## 6. 旧 code recipe 迁移

旧 recipe 不直接整体删除，而是按以下顺序退出运行时：

1. 先新增 `freeform`，保证现有样片可以在其上运行；
2. 将有保留价值的 ref-shots 和项目样例迁到 `examples/gallery` 或独立项目目录；
3. 将确实仍有参考价值的叙事 / 审美说明移到 `docs/` 或 `examples/`，明确“可选建议”；
4. 从 `tt recipe list`、schema、审计和文档中移除旧 code recipe ID；
5. 更新所有当前引用，不保留旧 ID 别名或兼容映射；
6. `medical-3d`、`repo-explainer` 与其他旧 code recipe 一样，整体作为普通配方归档；
7. 所有旧 ref-shots 集中移动到仓库根 `archive/ref-shots/<recipe>/`，recipe 本体移动到 `archive/code-recipes/<id>/`；两者均不进入 skill 发布包，也不被 catalog 注册；
8. M5（门禁与联系表解耦）和 M6（params 4 格联系表）移入 `docs/QA-SHEET-FOLLOWUP.zh-CN.md`，不阻塞本次重构。

params recipe 不受影响。

## 7. 实施阶段

### 阶段 A：最小 freeform

- 新增 `freeform` recipe；
- 放宽非必要 `rules` 校验；
- 接通中性字幕 / 音频选择；
- 用 `repo-explainer` 样例验证编译与预览。

### 阶段 B：开放高级图形能力

- 接入 Three；
- 增加 `scene.setup`；
- 验证预览、stills 与导出的能力一致；
- 做一个粒子或三维线框实验镜头。

### 阶段 C：退出旧 code recipe

- 迁移 examples；
- 更新 recipe 审计、baseline 和测试；
- 更新 `SKILL.md`、`references/` 与架构文档；
- 删除旧运行时 ID 和重复风格约束。

### 阶段 D：完整验证与合并

- 运行单元测试、编译确定性检查和必要的技术回归；
- 由用户通过预览完成视觉验收；
- 确认 params recipe 未受影响；
- 全部跑通后再合并 `main`。

## 8. 风险与应对

| 风险 | 应对 |
|---|---|
| 画面质量波动变大 | 保留可选 gallery 和设计文档，但不强制读取或套用 |
| 字幕 / 音频配置失去默认值 | 提供明确的项目级 override 和最小示例 |
| 混合片子加载 Three 后的内存增量 | 预览与导出均已支持 Three；后续只需测量全片加载的实际内存成本 |
| setup 引入不可复现状态 | 禁止墙钟、网络和无种子随机；状态只能由场景输入与时间决定 |
| 旧审计和 baseline 失效 | 将测试对象迁移到 freeform examples，不保留双套契约 |
| 长片资源内存增长 | 先记录现状，不在本次重构中提前改资源淘汰策略 |

## 9. 完成标准

- `tt recipe list` 中只剩 `freeform` 一个 code recipe，以及保留的 params recipes；
- `repo-explainer` 不再依赖旧的风格 recipe；
- Agent 可以不读任何固定风格 recipe 完成自由场景；
- Three 与 setup 至少各有一个可运行示例；
- 公共字幕、配音和转场能力仍可正常使用；
- 旧 code recipe 引用清理完毕；
- 技术测试通过，用户预览确认后合并 `main`。
