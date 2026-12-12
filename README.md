<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_logo.png">
    <img src="https://raw.githubusercontent.com/ticktoon/ticktoon/main/assets/ticktoon_logo_dark_text.png" alt="Ticktoon" width="640">
  </picture>

# Ticktoon Skill

<p><strong>Agent authoring layer for Ticktoon. Storyboard in, MP4 out.</strong></p>

<p>
    <a href="https://nodejs.org/"><img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white"></a>
    <a href="https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API"><img alt="Protocol v1.0" src="https://img.shields.io/badge/Protocol-v1.0-08A9E6?style=flat-square"></a>
    <a href="https://www.google.com/chrome/"><img alt="Chrome 120+" src="https://img.shields.io/badge/Chrome-120%2B-263238?style=flat-square&logo=googlechrome&logoColor=white"></a>
    <a href="LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/License-Apache_2.0-blue?style=flat-square"></a>
    <a href="https://github.com/ticktoon/ticktoon-skill/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/ticktoon/ticktoon-skill?style=flat-square&label=release"></a>
    <a href="https://github.com/ticktoon/ticktoon-skill/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/ticktoon/ticktoon-skill?style=flat-square&logo=github&label=Stars"></a>
</p>

<p><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a></p>
</div>

**Ticktoon Skill is the agent authoring layer for [Ticktoon](https://github.com/ticktoon/ticktoon).**

An LLM writes one `storyboard.json`. The platform compiles it into protocol v1.0 `composition.json`; the engine renders every frame synchronously with `tick(t)`; Chrome exports an ordinary MP4.

## What it can do

The runtime has one default code recipe, `general`, plus three fixed-template params recipes. Use `general` whenever no fixed template matches: code scenes can draw freely with Canvas or Three and optionally use the public kit, while params scenes fill a fixed template through `scene.params`. `tt recipe list` is the authoritative, always-current shelf.

**[Watch the showcase](https://ticktoon.github.io/ticktoon-skill/showcase/)** — complete videos and their storyboard sources.

| Recipe | Picture | Content path | Best for |
|---|---|---|---|
| `general` | Your own Canvas / Three composition; no prescribed palette, layout, or narrative style | `scene.code`, optional `scene.setup` | anything without a matching fixed template: explainers, custom graphics, mixed visual styles, typography, diagrams, particles, and 3D |
| `news-broadcast` | Fixed vertical news card: blue radial background, world map, flowing lines | `scene.params` | breaking-news cards, title / body / source |
| `bar-race` | Dark vertical race chart, slanted title, animated year and reflection | `scene.params` | 2–18 entities racing from start values to end values |
| `footage` | Full-frame real footage with short overlay lines | `scene.params` | Pexels or local footage montage |

Also included:

- **Freeform Canvas / Three with optional setup** — initialize persistent objects once in `scene.setup`, draw every frame in `scene.code`; the compiler adds `"needs": ["three"]` automatically when a scene calls `api.three()`, so there is nothing to declare by hand.
- **Optional injected kit** — `TT.text`, `TT.pen`, `TT.mark`, `TT.board`, `TT.geom`, `TT.chart`, `TT.newsBg`, `TT.chronicle`, `TT.anatomy`, and more. The compiler injects only the members each scene uses; transition boundaries separately receive `TT.transition` in a generated dual-frame scene.
- **Optional captions: 6 styles + `none`** — plain, perchar, karaoke, collage, vertical, tornpaper, with per-character timing and subject avoidance.
- **Narration and sound** — TTS is selected internally: Volc when its credentials are complete, otherwise zero-key Edge TTS; optional BGM/SFX support fades, voice ducking, and per-film `uses.audio` overrides.
- **Stock footage** — Pexels search, download, attribution, and caching. Missing keys or failed downloads stop explicitly; local videos need no Pexels key.
- **Preview and review** — read-only preview, stills, and probe receipts; per-frame pen annotations in the preview page, with each batch handed to the agent for interpretation and revision. Rebuild and preview again for the next round.
- **Human review, optional diagnostics** — picture quality is judged by the human in Preview Studio; the creation flow does not sample contact sheets or auto-revise from image reading. `tt stills` / `tt probe` are on-demand diagnostics; `tt det` checks compile determinism. `tt qa` (render error gate + 12-cell sheet) remains available as an opt-in tool but is not part of the default flow.
- **Direct MP4** — H.264 + AAC through WebCodecs and Mediabunny; no external FFmpeg executable.
- **Formats** — 1920×1080@30 and 1080×1920@30.

## Quick start

Ticktoon Skill is not a standalone application. It is a creative capability invoked by agents such as WorkBuddy. Once installed, describe the subject, duration, and style in natural language; the agent selects a recipe, writes the storyboard, generates narration and visuals, and opens the reviewer.

### 1. Install

Type in the chat (works on WorkBuddy, Claude Code and other agent platforms):

```text
Install github.com/ticktoon/ticktoon-skill for me
```

Or from the command line:

```bash
npx skills add ticktoon/ticktoon-skill
```

**From source (contributors):**

```bash
git clone https://github.com/ticktoon/ticktoon-skill.git
cd ticktoon-skill/skills/ticktoon
npm install && node scripts/doctor.mjs --install
```

Requirements: Node.js 18+ (22 LTS recommended), Chrome 120+, WebGL2. First use automatically installs dependencies, restores assets and checks the environment.

### 2. Start creating

After installation, invoke the skill from the skill list or name it directly in the conversation:

> Help me make a breaking-news video.

> Use ticktoon-skill to make a 60-second explainer about compound interest for viewers with no finance background. Combine animated typography with a clear chart; choose a visual direction that fits the story.

> Use ticktoon-skill to make a 60–90-second historical episode titled “Why did Liu Bang release the convicts?” with maps, documents, and restrained character-like symbols.

Once the film is generated, WorkBuddy provides a preview URL. You can play it, inspect individual frames, or continue requesting revisions in the conversation. The screenshot below shows creation, annotation-driven fixes, and review connected in one workflow.

![Ticktoon creation, annotation-driven revisions, and review in WorkBuddy](assets/readme/创作-审片.jpg)

Narration is selected internally: Volc TTS when its credentials are complete, otherwise zero-key Edge TTS. Configure Volc TTS and Pexels with `node scripts/auth.mjs set <KEY> <value>`. Credentials are read only from environment variables or `~/.dh-video/credentials.json`, and are never written to a storyboard or project.

## Architecture

The runtime has four layers, deliberately small:

| Layer | Lives in | Responsibility | The agent reads it |
|---|---|---|---|
| Operating contract | `SKILL.md` | routing, authoring loop, red lines, delivery checks | every task |
| Recipe spec | `recipes/<id>/` | `recipe.json`, `skeleton.storyboard.json`, optional `recipe.md`; params recipes add `template.js` | selected params docs as needed; general needs no style guide |
| Runtime reference | `references/` | API manual for `scene.code` and public kit | one page when needed |
| Content | `<project>/storyboard.json` | this film's scenes, narration, captions, assets, code, params | **writes** |

Below the authoring layers sit the implementation layers: `platform/kit/` (public kit and caption styles), the six-stage compiler in `platform/compile/`, the quality pipeline in `platform/inspect/`, and the Ticktoon engine.

Two units carry everything:

| Unit | Where | It owns | It does not own |
|---|---|---|---|
| **recipe** | `recipes/` | `mode` and optional `rules`, `captions`, `audio`, `pacing`; params recipes require `rules` and own `template` (`draw / params / resources / needs / defaultSfx / sfxTrack / inkless`) | content, narrative, drawing; general owns no universal visual style |
| **kit** | `platform/kit/` | optional reusable drawing vocabulary: text, pen, mark, board, geometry/camera, transition, captions, news background, chronicle, anatomy | composition, subject matter |

A recipe has exactly one of two modes. In `mode: "code"`, scenes write `scene.code`, may add one-time `scene.setup`, and can use any relevant public kit or Three. `rules` are optional for code recipes; general omits them, so `RULES` is `{}` rather than a hidden set of whiteboard constraints. In `mode: "params"`, scenes write `scene.params`, and the recipe's own `template.js` draws the frame. Fonts are not owned by recipes: the font library lives in `assets/fonts/manifest.json`. Code scenes declare selected keys in `scene.resources` (`{"type":"font","name":"<manifest key>"}`), with `src` filled at compile time; params templates hardcode font keys and declare them in `template.resources`. Colors come from kit defaults or hex written directly in `scene.code`; backgrounds are painted by scene code or templates. All values are static and traceable.

## Authoring workflow

The authoring model is deliberately narrow: one storyboard, one compile chain, and one synchronous render path. The storyboard is the only authored file; recipes provide technical contracts and optional defaults, params recipes carry fixed templates, and the kit provides optional drawing vocabulary.

```text
user request
   ↓
SKILL.md ── selects a recipe and reads the required storyboard / params docs
   ↓
storyboard.json                  ← the only file the agent writes
   ├─ scene.code + optional setup           general: custom Canvas / Three content
   └─ scene.params               params recipe: fields for the recipe template
   ↓
schema → resolve → plan → emit → check → assemble
   ↓
composition.json
   ↓
ticktoon tick(t)                 one synchronous render path
   ├─ read-only preview / pen annotations
   ├─ stills / probe / qa / det
   └─ WebCodecs + Mediabunny → MP4 (H.264 + AAC)
```

### Resources (scene.resources)

Scenes declare external assets through `scene.resources`, with four `type` values:

| type | Loading | Read via | src source | Notes |
|---|---|---|---|---|
| `image` | `new Image()` | `api.img(name)` | direct src | Images and SVG (SVG is rasterized for drawing) |
| `video` | browser video | `api.video(name)` | direct src | Optional `start` seconds offset |
| `font` | `FontFace` | `fontKey` in `TT.text` | **manifest key**, src filled at compile time | Built-in assets in `assets/fonts/manifest.json` |
| `data` | `fetch → bytes` | `api.data(name)` | direct src | Raw `Uint8Array`: JSON / CSV / GLB / HDR / … |

Key boundaries:

- **Manifest serves built-in assets only** (font / bgm / sfx). They are referenced by stable semantic keys so swapping a file never changes the storyboard. `image` / `video` / `data` are per-film temporary assets: write the src path directly (e.g. `skill:assets/data/foo.json`); they do not go into a manifest.
- **The engine does not parse `data`**: it reads the file as raw bytes (`Uint8Array`) and caches it by src. Decoding and format meaning belong to `scene` top-level code / kit (`new TextDecoder().decode(api.data(name))` for text, then `JSON.parse`; a GLB or HDR gets its own parser — decode once and capture it rather than redoing it every frame). Large assets (interpolation data, chart data, config, captions, LUTs) should therefore live in data files, not in `scene.code` or `scene.setup`, each of which has a 50,000-character cap.
- Only reference resources declared in the current scene via `api.img` / `api.video` / `api.data`; undeclared references raise `CODE_RESOURCE_MISSING` at compile time.

Compilation is deterministic: the same storyboard and inputs produce the same `composition.json`, which `tt det` verifies. Progressive disclosure is part of the design too: `SKILL.md` only routes; the agent reads the storyboard contract and, for params recipes, the relevant template documentation. Consult `references/` one page at a time, as needed.

## Dual-frame transitions: real boundary compositing

A transition is not an exit overlay on scene A followed by an entrance from black on scene B. The compiler emits a dedicated transition `code scene` that draws both neighboring scenes into offscreen canvases and composites the two complete frames. In `push-left / push-up`, the pictures stay joined as they move; `wipe-left / wipe-up` reveals B directly over A; `iris` opens directly onto B. None requires a mechanical black gap.

The storyboard only selects a fixed preset on the outgoing scene:

```json
{
  "id": "s01",
  "duration": 4,
  "transition": "push-up",
  "code": "/* complete scene A */"
}
```

The 10 fixed presets cover crossfade, left/up wipes and pushes, zoom, glitch, and iris, plus the GL Transitions–inspired `squares-wire` and `morph`. Direction is part of the complete preset name rather than a separate knob; there are no in/out, center, or duration parameters. Pattern transitions still use deterministic Canvas paths and slices, without WebGL or pixel readback. Dual-frame transitions apply to `scene.code` boundaries. Text already painted into a scene is simply part of the whole frame—there is no special caption compositor.

The visual timeline is `(A-D/2) + T(D) + (B-D/2)`, so total duration is unchanged. Narration, SFX, BGM, and SRT retain the original A/B logical timeline rather than following the generated visual nodes. See the [transition protocol](skills/ticktoon/references/transition.md).

## QA: one browser session for frames, receipts, and the contact sheet

`tt qa` applies only to `code` recipes. `params` recipes use fixed templates, skip QA, and go straight to `tt preview`. For code recipes, `tt qa` is not a loop of screenshots. It builds once, opens a single local Chrome session over CDP, samples 24–30 frames across the film, and asks the engine's own capture path for each frame:

```text
pause → seek(t) → await video.settle(t) → synchronous tick(t) redraw → PNG
```

Frame readiness is decided by the engine, not by a fixed sleep. A fast machine does not wait idly; a slow machine or a heavy video does not sample a black or stale frame before the video has settled.

The same in-page callback computes a 32×18 luminance probe and paints the frame into the 12-cell contact sheet. The frame's real receipts (ink boxes / text / captions) are read right after the capture. The sheet is composed in the page—no second render pass and no shipping N PNGs back to Node just to tile them.

Sampling is scene-aware: every scene gets at least one frame; a single frame sits at 55% of the scene, multiple frames spread from 18% to 82%, avoiding entrances and exits. The contact sheet takes the first frame at 6% and the last at 94%. The sheet is visual evidence, not a scorecard.

The machine gate is deliberately light: `RENDER_PAGE_ERROR` and `QA_INK_EMPTY` (a scene unit executed but left no visible ink). Safe areas, collisions, text overlap, caption bands, contrast, and hold time are not scored—the contact sheet and a human / agent judge those. Reports contain only issues that actually fired; demoted checks are not kept around.

**Comparison of two QA approaches** (local measurement, 27-frame code-scene run; Ticktoon data includes build):

| Item | Playwright screenshot approach | Ticktoon Canvas approach |
|---|---|---|
| Browser start | 2.57s | 0.51s |
| Frame-readiness check | 2 RAF + 140ms fixed sleep | engine `video.settle(t)` |
| Fixed wait, 27 frames | 4.2–4.7s | 0 (no fixed wait) |
| Full QA | — | `tt qa` 4.1s |
| npm dependency | playwright + core: ~4.1MB download / ~18.7MB on disk, Node ≥20 | reuses existing `ws`, Node ≥18 |

At 60–120Hz, the Playwright screenshot approach needs 4.2–4.7s for fixed waits alone, comparable to the Ticktoon Canvas approach's entire 4.1s QA run. In a full `tt ci --deep` measurement, the Ticktoon Canvas approach saved about 18s on browser startup alone; the full local run took 42.2s. QA, stills, snapshot, and render share the same local-Chrome CDP driver, with no extra automation framework layer to install.

## Live preview and annotation-driven revisions: mark issues directly for the agent

`tt preview --dir my-video` starts or reuses one global persistent preview server, with WorkBuddy or another host opening its built-in page; it does not launch an additional external Chrome window. Switching projects retargets the existing server without opening another port or reviewer. After editing the storyboard, run `tt build` again and the page refreshes automatically. Annotations are saved to disk; exports are requested through chat while the preview server remains running.

When something looks wrong, draw on the frame and leave a note in the bottom annotation dock:

1. Click **画笔圈注** (pen annotation); the preview pauses at the current frame, and you can circle or mark the problem area with the pen.
2. Write the description and click **完成圈注** (finish annotation). It enters the in-page send list. You can jump to another timestamp, add more, or remove a draft.
3. Click **发送圈注** (send annotations). The whole batch is POSTed to the local preview server and written to `<project>/annotations/<batch>/`. Each item carries the description, time, matching scene clip, and three PNGs: the original frame, the ink-only layer, and the composed annotated frame.
4. Sending shows a two-second translucent notice at the top of the page. When revisions are requested in the conversation, the agent first acknowledges the batch count and per-item summaries, then reads the images and makes the fixes; the preview refreshes after the rebuild. `tt annotations` can also read the latest unhandled batch. The agent opens `annotatedFrame` to inspect the annotation and uses `desc` / `t` / `clip` to locate the scene to revise.
5. Edit `storyboard.json` → `tt build` → `tt preview` again. When done, `tt annotations --dir my-video --ack <batch-id>` marks the batch handled.

![Annotate frames and send a batch in the Ticktoon reviewer](assets/readme/审片-圈注.jpg)

The review–annotate–revise loop is closed: the agent no longer has to guess which frame or element the user means from chat alone. The annotation and screenshot are the locating evidence. `annotations/` holds user input, is not written to `out/`, and survives rebuilds. The entire loop still changes only the storyboard; no second runtime or visual editor is introduced.

> The preview uses real TTS tracks from the first build and plays picture, narration, and BGM together. Export reads the same composition without rebuilding audio.

## Manual operation and debugging (CLI)

When working without an agent, or troubleshooting compilation, preview, QA, or export independently, run the commands below manually. Day-to-day creation in WorkBuddy does not require running them one by one.

```bash
node platform/cli.mjs new my-video --recipe general              # scaffold a project
node platform/cli.mjs build --dir my-video                          # compile with real audio tracks
node platform/cli.mjs stills 0.6 3.1 9.4 --dir my-video             # stills + layout receipts
node platform/cli.mjs preview --dir my-video --port 5123            # read-only preview
node platform/cli.mjs annotations --dir my-video                    # read the batch sent from the preview
node platform/cli.mjs qa --dir my-video                             # must-gate + 12-cell contact sheet
node platform/cli.mjs det --twice --dir my-video                    # compile-determinism check
node platform/cli.mjs export --dir my-video                       # export current composition directly, no rebuild
```

`tt` refers to `node platform/cli.mjs` (or `npm run tt --`). `storyboard.json` is the only file you write. Everything under `out/` is a build product; do not hand-edit it. Run `build` again after changes and the preview refreshes automatically. Export MP4 only when explicitly needed, with no second preview-confirmation gate. Preview and export share the same composition and audio tracks; when the storyboard is unchanged, run `tt export` directly and do not rebuild the audio. Rendering defaults to 1× output, with `--render-scale 2` available for supersampling.

Useful commands:

| Command | Purpose |
|---|---|
| `tt recipe list / show <id> / audit` | list recipes, inspect one contract (mode / template), and audit skeletons |
| `tt annotations [--wait] [--all] [--ack [id]]` | read annotation batches; `--wait` waits for the next batch, `--ack` marks it handled |
| `tt lab [--port N]` | launch the Kit lab with real builds and engine previews |
| `tt ci [--deep]` | full regression: audit + double-build determinism; `--deep` runs QA for code scenes (params recipes skip it) |
| `tt ci --baseline [--write]` | compare skeleton compile fingerprints; refresh the baseline after review |

### Kit lab

```bash
# Node
node platform/cli.mjs lab --port 5199

# npm (lab is a subcommand; note the space after --)
npm run tt -- lab --port 5199
```

Then open:

- `http://127.0.0.1:5199/kit`: Kit Lab for shared drawing primitives and transitions.

Without `--port`, the default is 5125.

## Folder structure

```text
ticktoon-skill/
├── skills/
│   └── ticktoon/                # the installable skill (target of `npx skills add`)
│       ├── SKILL.md             # agent entry: routing, loop, red lines
│       ├── recipes/             # general + three params recipes
│       │   ├── general/
│       │   │   ├── recipe.json  # mode: code; no aesthetic rules or caption/audio defaults
│       │   │   ├── recipe.md    # short technical boundary
│       │   │   └── skeleton.storyboard.json
│       │   ├── news-broadcast/
│       │   │   ├── recipe.json  # mode: params + rules + template contract
│       │   │   ├── template.js  # fixed full-frame template: draw(g, p)
│       │   │   ├── recipe.md
│       │   │   └── skeleton.storyboard.json
│       │   └── ...              # bar-race / footage
│       ├── references/          # runtime API manual: storyboard, scene code, kit
│       ├── platform/
│       │   ├── compile/         # schema → resolve → plan → emit → check → assemble
│       │   ├── inspect/         # stills, probe, qa, det
│       │   ├── project/         # new, build, audit, regression
│       │   ├── kit/             # public kit namespaces + caption styles
│       │   └── preview/         # read-only preview + pen annotation
│       ├── scripts/             # render, doctor, auth, snapshot
│       └── assets/              # asset manifests, catalog, checksums (binaries restored from ticktoon-assets)
├── assets/                      # source of the npm package `ticktoon-assets`: fonts, BGM, SFX, demo images
├── archive/                     # retired code recipes and ref-shots; not registered or packaged
├── docs/                        # human/developer docs (not runtime input)
└── showcase/                    # GitHub Pages demo; not bundled into the skill
```

## Details

- Agent entry: [`skills/ticktoon/SKILL.md`](skills/ticktoon/SKILL.md)
- Runtime reference index: [`skills/ticktoon/references/README.md`](skills/ticktoon/references/README.md)
- Current architecture (Chinese): [`docs/ARCHITECTURE.zh-CN.md`](docs/ARCHITECTURE.zh-CN.md)
- Visual description dictionary, Chinese (human reference): [`docs/style-dictionary.md`](docs/style-dictionary.md)
- Audio chain notes (Chinese): [`docs/AUDIO.md`](docs/AUDIO.md)
- Pexels pipeline notes (Chinese): [`docs/PEXELS-PIPELINE.md`](docs/PEXELS-PIPELINE.md)
- Engine, protocol, and scene API: [`ticktoon`](https://github.com/ticktoon/ticktoon)

## License

Ticktoon Skill is licensed under the [Apache License 2.0](LICENSE). The Ticktoon engine is also Apache-2.0.
