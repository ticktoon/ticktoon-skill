import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog, normalizeStoryboard } from '../../platform/compile/schema.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const catalog = loadCatalog(ROOT);

test('code storyboard does not expose scene.needs', () => {
  const input = {
    recipe: 'general',
    format: { w: 1920, h: 1080, fps: 30 },
    scenes: [{
      id: 'three',
      duration: 5,
      needs: ['three'],
      setup: 'const hero = api.three({ rect: { x: 0, y: 0, width: W, height: H } });',
      code: 'hero.draw(ctx);',
    }],
  };
  const { bag, storyboard } = normalizeStoryboard(input, catalog);
  assert.ok(bag.errors.some((error) => error.code === 'SCENE_UNKNOWN_KEY' && error.path.includes('needs')));
  assert.equal(storyboard.scenes[0] && storyboard.scenes[0].needs, undefined);
});
