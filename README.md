<div align="right">
  <a href="https://github.com/ticktoon/ticktoon-skill/blob/develop/README.zh-CN.md">简体中文</a>
</div>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_logo.png">
    <img src="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_logo_dark_text.png" alt="Ticktoon" width="380">
  </picture>

  <h1>Let agents make videos.</h1>

  <p>
    <strong>Ticktoon Skill 3.0 · The creative extension layer for Ticktoon</strong><br>
    From a single prompt to finished films, news cards, race charts, footage overlays, and future media workflows.
  </p>

  <p>
    <a href="https://nodejs.org/"><img alt="Node.js 22+" src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&amp;logo=node.js&amp;logoColor=white"></a>
    <a href="https://github.com/ticktoon/ticktoon"><img alt="Ticktoon 3.0" src="https://img.shields.io/badge/Ticktoon-3.0-27C9A5?style=flat-square"></a>
    <a href="https://www.typescriptlang.org/"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&amp;logo=typescript&amp;logoColor=white"></a>
    <a href="https://www.google.com/chrome/"><img alt="Chrome" src="https://img.shields.io/badge/Chrome-required-263238?style=flat-square&amp;logo=googlechrome&amp;logoColor=white"></a>
    <a href="https://github.com/ticktoon/ticktoon-skill/blob/develop/LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/License-Apache--2.0-27C9A5?style=flat-square"></a>
  </p>

  <p>
    <a href="https://ticktoon.github.io/"><img alt="Watch films in the Ticktoon gallery" src="https://img.shields.io/badge/Watch_Films-Open_Gallery-ff6a3d?style=for-the-badge"></a>
    <a href="#quick-start"><img alt="Get started with Ticktoon Skill" src="https://img.shields.io/badge/Start_Creating-Quick_Start-27C9A5?style=for-the-badge"></a>
  </p>
</div>

<br>

<p align="center">
  <a href="https://ticktoon.github.io/">
    <img src="assets/readme/gallery-home.jpg" alt="Ticktoon gallery homepage with live film previews" width="100%">
  </a>
</p>

<p align="center"><sub>Explore live films, inspect the TypeScript behind each scene, and open the full gallery at <a href="https://ticktoon.github.io/">ticktoon.github.io</a>.</sub></p>

## Quick start

Requires **Node.js 22+**, **Chrome**, the **Ticktoon 3.0.x** engine (exact version in `skills/ticktoon/package.json`), and an agent that can read/write files and run commands.

```bash
npx skills add ticktoon/ticktoon-skill
```

Then describe the video:

```text
Use Ticktoon to make a 20-second product launch film with a deep-blue tech direction. Give me two visual directions first.
```

The agent creates the project, authors the visuals, prepares narration and media, and opens the Ticktoon workbench. Review the result, leave annotations, and ask the agent to export MP4 when ready.

<p align="center">
  <img src="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_studio.jpg" alt="Ticktoon workbench" width="100%">
</p>

<p align="center"><sub>Ticktoon workbench: preview, timeline, annotations, and export</sub></p>

## What it does today

| | |
|---|---|
| **Custom films**<br>Product launches, explainers, diagrams, data viz, code, particles, Three.js, and 3D visuals in TypeScript. | **Fixed recipes**<br>News cards, race charts, and footage overlays can be regenerated from params and media. |
| **Narration, captions, and sound**<br>Edge / Volc TTS, per-character timing, BGM, and SFX, with room for additional voice providers. | **Media and review**<br>Local video, Pexels search and caching, fonts and images, plus workbench annotations and export. |

### Built-in recipes

| Recipe | Format | Best for | Docs |
|---|---|---|---|
| `news-broadcast` | 1080×1920 | Breaking news, announcements, and briefs | [news-broadcast](skills/ticktoon/recipes/news-broadcast/recipe.md) |
| `bar-race` | 1080×1920 | Race charts and value changes for 2–18 entities | [bar-race](skills/ticktoon/recipes/bar-race/recipe.md) |
| `footage` | 1920×1080 | Local/Pexels footage, overlays, narration, and captions | [footage](skills/ticktoon/recipes/footage/recipe.md) |

Example prompts:

```text
Use the news-card recipe to make a 10-second briefing with this title and source.
```

```text
Turn this local video into a 30-second piece with narration and per-character captions.
```

## What else can be built

The skill is a creative extension layer for Ticktoon. Beyond the current recipes, external generation capabilities, content sources, and editorial workflows can be added:

| Direction | Possible workflows |
|---|---|
| **Seedance / Seedream** | The agent generates clips, first frames, backgrounds, or concept art into the appropriate `assets/` directory; Ticktoon uses them as video or image assets for typography, branding, chapters, captions, and composition. |
| **Blender / GLB** | The agent can build product models, spaces, cameras, and animation, package them as GLB, and place them in `assets/glb/`. Ticktoon uses the GLB as a 3D asset and adds titles, data, annotations, and narration. |
| **More TTS / voice cloning** | The agent generates audio through another voice provider or a stable voice, places it under `assets/audio/`, and connects it to the timeline for narration and captions. |
| **Podcasts and long audio** | Extract chapters, quotes, and captions into vertical clips, waveform animations, chapter cards, and data visuals. |
| **More media providers** | Add image, video, font, music, and SFX libraries with caching, source tracking, and attribution. |
| **Editorial workflows** | Connect research, scripting, storyboards, batch params, regional versions, and human review into an agent pipeline. |
| **New fixed recipes** | Package repeatable formats such as course notes, product launches, finance charts, sports briefs, book summaries, or podcast clips. |

The shared principle is that the agent generates or prepares media and places files in the project's `assets/` directories; Ticktoon consumes them through the normal resource declarations and timeline, with no separate “import” step. These are extension directions, not claims that every provider is built in today. Each integration belongs in a media provider, TTS adapter, or recipe, without changing the Ticktoon engine.

## Build your own recipe

A recipe can be as small as:

```text
parameter schema + fixed TypeScript template + optional media / audio / caption rules
```

The agent fills and validates params, and the generator emits a standard Ticktoon project. This keeps the visual system and pacing stable while allowing the same format to be reused with new copy, data, narration, and footage.

Good recipe candidates usually have:

- a fixed format, layout, and transition rhythm;
- explicit parameter fields and length limits;
- reusable fonts, backgrounds, components, and sound;
- content replacement without redesigning every frame.

For more expressive work, switch back to a normal Ticktoon project and edit `film.ts` and `scenes/` directly.

## Relationship to the Ticktoon engine

| Component | Responsibility |
|---|---|
| **Ticktoon engine** | `tick(frame)`, Canvas / Three.js, assets and audio, workbench, capture, annotations, and MP4 encoding |
| **Ticktoon Skill** | Agent routing, params and media preparation, TTS, recipes, editorial workflows, and further creative extensions |

Every generated result remains a standard Ticktoon project, so it can use the engine's checks, preview, diagnostics, and export.

## Credentials and media safety

Keys for providers such as Pexels and Volc are read from environment variables or local secure configuration, never written into `recipe.json`, video projects, logs, or chat. The user configures missing keys in their own terminal. Downloads retain source, author, and attribution metadata.

## License

Apache-2.0. See [LICENSE](LICENSE).
