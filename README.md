# Ticktoon Skill 3.0

The Agent authoring entry for Ticktoon 3.0. Create standard TypeScript film projects by default, or use a small set of deterministic params recipes for fixed layouts such as news cards, bar races, and footage overlays.

## How it relates to the Ticktoon engine

| | Responsibility |
|---|---|
| **Ticktoon engine** | `tick(frame)`, Canvas / Three.js, assets and audio, workbench, frame capture, and MP4 export |
| **Ticktoon Skill** | Project scaffolding, request routing, parameter validation, TTS/media preparation, and generating standard 3.0 projects from recipes |

The skill no longer maintains its own storyboard compiler, previewer, QA pipeline, or renderer.

## Install

```bash
npx skills add ticktoon/ticktoon-skill
```

Node.js 22+ and Chrome are required. The skill pins `ticktoon@3.0.0`, and generated projects lock to the same version.

## Custom films (default)

```bash
node "$SKILL_DIR/platform/cli.mjs" new my-film
cd my-film
```

Tell the Agent to read the project's `AGENTS.md`, then edit `film.ts` and `scenes/` directly:

```bash
npm run check
npx ticktoon reload
npx ticktoon sheet --evenly 5 --columns 3
npx ticktoon workbench
npx ticktoon render --out out/film.mp4   # only when export is explicitly requested
```

## Params recipes

```bash
node "$SKILL_DIR/platform/cli.mjs" recipe list
node "$SKILL_DIR/platform/cli.mjs" new my-news --recipe news-broadcast
node "$SKILL_DIR/platform/cli.mjs" generate --dir my-news
```

| Recipe | Format | Content |
|---|---|---|
| `news-broadcast` | 1080×1920 | Breaking-news title, body, source, and typing sound |
| `bar-race` | 1080×1920 | Race from start to end values for 2–18 entities |
| `footage` | 1920×1080 | Local/Pexels footage, short overlays, narration, and per-character captions |

To prepare media before the first generation:

```bash
node "$SKILL_DIR/platform/cli.mjs" new my-video --recipe footage --no-generate
node "$SKILL_DIR/platform/cli.mjs" assets fetch --dir my-video  # only for Pexels queries
node "$SKILL_DIR/platform/cli.mjs" generate --dir my-video
```

Edit `recipe.json`, then run `generate` again. Do not hand-edit generated `film.ts`, `scenes/`, resource declarations, or `timeline.json`; use a normal Ticktoon project when you need unrestricted visual authoring.

## Generated project

```text
my-film/
├─ film.ts
├─ scenes/
├─ assets/
├─ ticktoon.json
├─ timeline.json
├─ recipe.json          # recipe projects only
└─ AGENTS.md
```

## Older projects

Legacy 2.x storyboard / scene projects remain on `ticktoon@2.0.0` and the corresponding older skill. This branch does not provide automatic migration for storyboard, scene/setup, or the old CLI.

See the [Ticktoon 3.0 release notes](https://github.com/ticktoon/ticktoon/blob/main/docs/release-3.0.md) and [engine guide](https://github.com/ticktoon/ticktoon/blob/main/docs/engine.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
