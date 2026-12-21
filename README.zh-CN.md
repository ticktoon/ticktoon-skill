<div align="right">
  <a href="https://github.com/ticktoon/ticktoon-skill/blob/develop/README.md">English</a>
</div>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_logo.png">
    <img src="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_logo_dark_text.png" alt="Ticktoon" width="380">
  </picture>

  <h1>让 Agent，把视频做出来。</h1>

  <p>
    <strong>Ticktoon Skill 3.0 · Ticktoon 的创作扩展层</strong><br>
    从一句话生成影片，到新闻、榜单、实拍模板，再到更多素材、语音和内容工作流。
  </p>

  <p>
    <a href="https://nodejs.org/"><img alt="Node.js 22+" src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&amp;logo=node.js&amp;logoColor=white"></a>
    <a href="https://github.com/ticktoon/ticktoon"><img alt="Ticktoon 3.0" src="https://img.shields.io/badge/Ticktoon-3.0-27C9A5?style=flat-square"></a>
    <a href="https://www.typescriptlang.org/"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&amp;logo=typescript&amp;logoColor=white"></a>
    <a href="https://www.google.com/chrome/"><img alt="Chrome" src="https://img.shields.io/badge/Chrome-required-263238?style=flat-square&amp;logo=googlechrome&amp;logoColor=white"></a>
    <a href="https://github.com/ticktoon/ticktoon-skill/blob/develop/LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/License-Apache--2.0-27C9A5?style=flat-square"></a>
  </p>

  <p>
    <a href="https://ticktoon.github.io/"><img alt="观看 Ticktoon 影片作品集" src="https://img.shields.io/badge/%E8%A7%82%E7%9C%8B%E5%BD%B1%E7%89%87-%E6%89%93%E5%BC%80%E4%BD%9C%E5%93%81%E9%9B%86-ff6a3d?style=for-the-badge"></a>
    <a href="#快速开始"><img alt="开始使用 Ticktoon Skill" src="https://img.shields.io/badge/%E5%BC%80%E5%A7%8B%E5%88%9B%E4%BD%9C-%E5%BF%AB%E9%80%9F%E5%BC%80%E5%A7%8B-27C9A5?style=for-the-badge"></a>
  </p>
</div>

<br>

<p align="center">
  <a href="https://ticktoon.github.io/">
    <img src="assets/readme/gallery-home.jpg" alt="Ticktoon 影片作品集主页与实时预览" width="100%">
  </a>
</p>

<p align="center"><sub>在 <a href="https://ticktoon.github.io/">ticktoon.github.io</a> 观看实时渲染的影片，并查看每个场景背后的 TypeScript 源码。</sub></p>

## 快速开始

需要 **Node.js 22+**、**Chrome**、**Ticktoon 3.0.x** 引擎（精确版本见 `skills/ticktoon/package.json`），以及能读写文件并执行命令的 Agent 平台。

```bash
npx skills add ticktoon/ticktoon-skill
```

然后直接对 Agent 描述需求：

```text
用 Ticktoon 做一支 20 秒的深蓝科技风产品宣传片，先给我两个视觉方向。
```

Agent 会创建项目、编写画面、准备旁白和素材，并打开 Ticktoon 工作台。你只需继续提修改意见、预览和圈注，确认后再让 Agent 导出 MP4。

<p align="center">
  <img src="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_studio.jpg" alt="Ticktoon 工作台" width="100%">
</p>

<p align="center"><sub>Ticktoon 工作台：预览、时间轴、圈注与导出</sub></p>

## 现在可以做什么

| | |
|---|---|
| **自由创作影片**<br>产品宣传、科普、图解、数据可视化、代码、粒子、Three.js 和 3D 画面，都可以直接用 TypeScript 实现。 | **固定配方快速出片**<br>新闻卡、竞速排行榜、实拍压字等成熟版式，通过参数和素材即可重复生成。 |
| **旁白、字幕与声音**<br>支持 Edge / Volc TTS、逐字时间、BGM 和音效；也可以为其他语音 Provider 增加适配。 | **素材准备与审片**<br>支持本地视频、Pexels 检索与缓存、字体和图片；在统一工作台中预览、圈注和导出。 |

### 内置固定配方

| Recipe | 画幅 | 适合内容 | 文档 |
|---|---|---|---|
| `news-broadcast` | 1080×1920 | 突发新闻、公告、快讯 | [news-broadcast](skills/ticktoon/recipes/news-broadcast/recipe.md) |
| `bar-race` | 1080×1920 | 2–18 个实体的竞速排行和数据变化 | [bar-race](skills/ticktoon/recipes/bar-race/recipe.md) |
| `footage` | 1920×1080 | 本地/Pexels 实拍、压屏短句、旁白和逐字字幕 | [footage](skills/ticktoon/recipes/footage/recipe.md) |

对 Agent 可以直接说：

```text
用新闻卡模板做一条 10 秒快讯，标题是……，来源是……
```

```text
把这段本地视频做成 30 秒短片，保留旁白并加逐字字幕。
```

## 还能扩展出哪些玩法

Skill 是 Ticktoon 的创作扩展层。除了现有三个配方，还可以把外部生成能力、内容来源和栏目流程接进来：

| 方向 | 可以做出的玩法 |
|---|---|
| **Seedance / Seedream** | Agent 生成视频片段、首帧、背景或概念图并放入对应 `assets/` 目录，Ticktoon 将其作为视频或图片素材，继续完成排版、字幕、品牌包装、章节和合成。 |
| **Blender / GLB** | Agent 直接制作产品模型、空间、镜头和动画并打包成 GLB，放入 `assets/glb/`；Ticktoon 把它当作 3D 素材使用，并叠加标题、数据、标注与讲解。 |
| **更多 TTS / 声音克隆** | Agent 通过其他语音服务或固定音色生成音频，放入 `assets/audio/` 并接入时间轴，为栏目、口播和多语言版本批量制作旁白与字幕。 |
| **播客与长音频** | 从播客或访谈中提取章节、金句和字幕，生成竖屏切片、声波动画、章节卡片和数据视觉。 |
| **更多素材 Provider** | 接入图像、视频、字体、音乐和音效库，保留缓存、来源与授权信息。 |
| **内容工作流** | 选题、脚本、分镜、批量参数、多版本输出和人工圈注可以串成固定的 Agent 流程。 |
| **新的固定配方** | 把成熟栏目包装成参数化模板，例如课程要点、产品发布、财经榜单、赛事快报、书籍解读或播客切片。 |

这些玩法的共同点是：Agent 负责生成或准备素材，并把文件放进项目的 `assets/` 对应目录；Ticktoon 通过统一的资源声明和时间轴直接使用，不需要额外的“导入”步骤。以上是推荐的扩展方向，不代表当前已经内置所有 Provider。接入时应作为独立的素材 Provider、TTS 适配器或 recipe，不需要改动 Ticktoon 引擎。

## 写一个自己的固定配方

一个新 recipe 可以理解为：

```text
参数 schema + 固定 TypeScript 模板 + 可选素材 / 音频 / 字幕规则
```

Agent 只负责填写和校验参数，生成器输出标准 Ticktoon 项目。这样既能保留稳定的视觉与节奏，也能让同一栏目批量替换文案、数据、配音和素材。

适合做成 recipe 的内容通常具备：

- 固定画幅、版式和转场节奏；
- 明确的参数字段和长度限制；
- 可重复使用的字体、背景、组件和声音；
- 只替换内容，不需要每次重新设计画面。

需要更自由的表达时，随时回到普通 Ticktoon 项目，直接编写 `film.ts` 和 `scenes/`。

## 与 Ticktoon 引擎的分工

| 组件 | 职责 |
|---|---|
| **Ticktoon 引擎** | `tick(frame)`、Canvas / Three.js、资源与音频、工作台、截图、圈注和 MP4 编码 |
| **Ticktoon Skill** | Agent 路由、参数与素材准备、TTS、recipe、栏目工作流和更多创作扩展 |

生成结果始终是标准 Ticktoon 项目，因此可以继续使用引擎的检查、预览、诊断和导出能力。

## 凭证与素材安全

Pexels 和 Volc 等 Provider 的 Key 只从环境变量或本地安全配置读取，不写入 `recipe.json`、视频项目、日志或对话。缺少 Key 时，由用户自行在终端配置；素材下载保留来源、作者和授权信息。

## 许可证

Apache-2.0，详见 [LICENSE](LICENSE)。
