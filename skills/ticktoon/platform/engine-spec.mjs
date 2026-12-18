/**
 * Single source of truth for the Ticktoon engine version this skill targets.
 *
 * The pin lives in this package's own `dependencies.ticktoon`, so bumping the
 * engine is a one-line change to package.json instead of a hunt through the
 * scaffolder and the doctor hints. `TICKTOON_LOCAL_ENGINE` still wins, for
 * local linking during engine development (`file:/path/to/engine`).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const pinned = pkg.dependencies?.ticktoon;

if (!pinned) {
  throw new Error(`package.json is missing dependencies.ticktoon in ${ROOT}`);
}

/**
 * Version spec written into generated projects and quoted in doctor hints;
 * an exact version such as `3.0.3-next.0`, or a `file:` path when linked.
 */
export const ENGINE_SPEC = process.env.TICKTOON_LOCAL_ENGINE || pinned;
